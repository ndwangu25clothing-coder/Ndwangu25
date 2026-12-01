import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { DeliveryAddress, SouthAfricanProvince } from '../types';
import { SA_PROVINCES } from './format';

export const SCOPES = [
  'https://www.googleapis.com/auth/contacts',
  'https://www.googleapis.com/auth/contacts.other.readonly',
  'https://www.googleapis.com/auth/contacts.readonly',
  'https://www.googleapis.com/auth/directory.readonly',
  'https://www.googleapis.com/auth/user.addresses.read',
  'https://www.googleapis.com/auth/user.birthday.read',
  'https://www.googleapis.com/auth/user.emails.read',
  'https://www.googleapis.com/auth/user.gender.read',
  'https://www.googleapis.com/auth/user.organization.read',
  'https://www.googleapis.com/auth/user.phonenumbers.read',
] as const;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

// Access token kept strictly in memory (never localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!user || !isSigningIn) {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain a Google Contacts access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const googleLogout = async (): Promise<void> => {
  cachedAccessToken = null;
  await auth.signOut();
};

export interface PeopleName {
  displayName?: string;
  givenName?: string;
  familyName?: string;
}

export interface PeopleEmail {
  value?: string;
  type?: string;
}

export interface PeoplePhone {
  value?: string;
  type?: string;
}

export interface PeopleAddress {
  formattedValue?: string;
  streetAddress?: string;
  extendedAddress?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
  type?: string;
}

export interface PeopleBirthday {
  date?: {
    year?: number;
    month?: number;
    day?: number;
  };
  text?: string;
}

export interface PeopleGender {
  value?: string;
  formattedValue?: string;
}

export interface PeopleOrganization {
  name?: string;
  title?: string;
  department?: string;
}

export interface PeoplePhoto {
  url?: string;
  default?: boolean;
}

export interface GooglePerson {
  resourceName: string;
  etag?: string;
  names?: PeopleName[];
  emailAddresses?: PeopleEmail[];
  phoneNumbers?: PeoplePhone[];
  addresses?: PeopleAddress[];
  birthdays?: PeopleBirthday[];
  genders?: PeopleGender[];
  organizations?: PeopleOrganization[];
  photos?: PeoplePhoto[];
  source?: 'profile' | 'contacts' | 'other' | 'directory';
}

export interface ContactFormInput {
  givenName: string;
  familyName: string;
  email: string;
  phone: string;
  streetAddress: string;
  city: string;
  region: string;
  postalCode: string;
  organization: string;
  jobTitle: string;
}

async function peopleApiFetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('AUTH_EXPIRED');
  }

  if (!res.ok) {
    let message = `Google Contacts request failed (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // Ignore parse failure
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return {} as T;
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}

export async function fetchMyGoogleProfile(accessToken: string): Promise<GooglePerson> {
  const personFields =
    'names,emailAddresses,phoneNumbers,addresses,birthdays,genders,organizations,photos';
  const person = await peopleApiFetch<GooglePerson>(
    `https://people.googleapis.com/v1/people/me?personFields=${personFields}`,
    accessToken
  );
  return { ...person, source: 'profile' };
}

export async function fetchGoogleContactsBundle(accessToken: string): Promise<{
  connections: GooglePerson[];
  otherContacts: GooglePerson[];
  directoryPeople: GooglePerson[];
}> {
  const connectionFields = 'names,emailAddresses,phoneNumbers,addresses,organizations,photos';

  const [connectionsRes, otherRes, directoryRes] = await Promise.allSettled([
    peopleApiFetch<{ connections?: GooglePerson[] }>(
      `https://people.googleapis.com/v1/people/me/connections?personFields=${connectionFields}&pageSize=100&sortOrder=FIRST_NAME_ASCENDING`,
      accessToken
    ),
    peopleApiFetch<{ otherContacts?: GooglePerson[] }>(
      `https://people.googleapis.com/v1/otherContacts?readMask=names,emailAddresses,phoneNumbers,photos&pageSize=50`,
      accessToken
    ),
    peopleApiFetch<{ people?: GooglePerson[] }>(
      `https://people.googleapis.com/v1/people:listDirectoryPeople?readMask=names,emailAddresses,phoneNumbers,organizations,photos&sources=DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE&pageSize=50`,
      accessToken
    ),
  ]);

  if (
    connectionsRes.status === 'rejected' &&
    connectionsRes.reason instanceof Error &&
    connectionsRes.reason.message === 'AUTH_EXPIRED'
  ) {
    throw connectionsRes.reason;
  }

  const connections =
    connectionsRes.status === 'fulfilled'
      ? (connectionsRes.value.connections || []).map((p) => ({ ...p, source: 'contacts' as const }))
      : [];

  const otherContacts =
    otherRes.status === 'fulfilled'
      ? (otherRes.value.otherContacts || []).map((p) => ({ ...p, source: 'other' as const }))
      : [];

  const directoryPeople =
    directoryRes.status === 'fulfilled'
      ? (directoryRes.value.people || []).map((p) => ({ ...p, source: 'directory' as const }))
      : [];

  return { connections, otherContacts, directoryPeople };
}

export async function searchGoogleContacts(
  accessToken: string,
  query: string
): Promise<GooglePerson[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const readMask = 'names,emailAddresses,phoneNumbers,addresses,organizations,photos';
  const res = await peopleApiFetch<{ results?: Array<{ person: GooglePerson }> }>(
    `https://people.googleapis.com/v1/people:searchContacts?query=${encodeURIComponent(
      trimmed
    )}&readMask=${readMask}&pageSize=30`,
    accessToken
  );
  return (res.results || []).map((r) => ({ ...r.person, source: 'contacts' as const }));
}

export async function createGoogleContact(
  accessToken: string,
  input: ContactFormInput
): Promise<GooglePerson> {
  const body = buildPersonPayload(input);
  const created = await peopleApiFetch<GooglePerson>(
    'https://people.googleapis.com/v1/people:createContact?personFields=names,emailAddresses,phoneNumbers,addresses,organizations,photos',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
  return { ...created, source: 'contacts' };
}

export async function updateGoogleContact(
  accessToken: string,
  resourceName: string,
  etag: string | undefined,
  input: ContactFormInput
): Promise<GooglePerson> {
  const body = {
    ...buildPersonPayload(input),
    ...(etag ? { etag } : {}),
  };
  const updated = await peopleApiFetch<GooglePerson>(
    `https://people.googleapis.com/v1/${resourceName}:updateContact?updatePersonFields=names,emailAddresses,phoneNumbers,addresses,organizations&personFields=names,emailAddresses,phoneNumbers,addresses,organizations,photos`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    }
  );
  return { ...updated, source: 'contacts' };
}

export async function deleteGoogleContact(
  accessToken: string,
  resourceName: string
): Promise<void> {
  await peopleApiFetch(
    `https://people.googleapis.com/v1/${resourceName}:deleteContact`,
    accessToken,
    { method: 'DELETE' }
  );
}

function buildPersonPayload(input: ContactFormInput) {
  const payload: Record<string, unknown> = {
    names: [
      {
        givenName: input.givenName.trim(),
        familyName: input.familyName.trim(),
      },
    ],
  };

  if (input.email.trim()) {
    payload.emailAddresses = [{ value: input.email.trim(), type: 'home' }];
  } else {
    payload.emailAddresses = [];
  }

  if (input.phone.trim()) {
    payload.phoneNumbers = [{ value: input.phone.trim(), type: 'mobile' }];
  } else {
    payload.phoneNumbers = [];
  }

  if (input.streetAddress.trim() || input.city.trim() || input.region.trim() || input.postalCode.trim()) {
    payload.addresses = [
      {
        streetAddress: input.streetAddress.trim(),
        city: input.city.trim(),
        region: input.region.trim(),
        postalCode: input.postalCode.trim(),
        country: 'South Africa',
        type: 'home',
      },
    ];
  } else {
    payload.addresses = [];
  }

  if (input.organization.trim() || input.jobTitle.trim()) {
    payload.organizations = [
      {
        name: input.organization.trim(),
        title: input.jobTitle.trim(),
      },
    ];
  } else {
    payload.organizations = [];
  }

  return payload;
}

export function matchProvince(raw?: string): SouthAfricanProvince {
  if (!raw) return 'Gauteng';
  const normalized = raw.trim().toLowerCase();
  const matched = SA_PROVINCES.find(
    (p) =>
      p.toLowerCase() === normalized ||
      normalized.includes(p.toLowerCase()) ||
      (p === 'KwaZulu-Natal' && (normalized.includes('kzn') || normalized.includes('kwazulu'))) ||
      (p === 'Western Cape' && (normalized === 'wc' || normalized.includes('cape town'))) ||
      (p === 'Gauteng' && (normalized === 'gp' || normalized.includes('johannesburg') || normalized.includes('pretoria')))
  );
  return matched || 'Gauteng';
}

export function extractDeliveryFromPerson(person: GooglePerson): Partial<DeliveryAddress> & {
  displayName: string;
  organization?: string;
  birthday?: string;
  gender?: string;
  photoUrl?: string;
} {
  const primaryName = person.names?.[0];
  const displayName =
    primaryName?.displayName ||
    [primaryName?.givenName, primaryName?.familyName].filter(Boolean).join(' ') ||
    person.emailAddresses?.[0]?.value ||
    'Unnamed Contact';

  const email = person.emailAddresses?.[0]?.value || '';
  const phone = person.phoneNumbers?.[0]?.value || '';
  const addr = person.addresses?.[0];

  const bday = person.birthdays?.[0];
  const birthday = bday?.date
    ? [bday.date.year, bday.date.month, bday.date.day].filter(Boolean).join('-')
    : bday?.text;

  const gender = person.genders?.[0]?.formattedValue || person.genders?.[0]?.value;
  const org = person.organizations?.[0];
  const organization = [org?.title, org?.name].filter(Boolean).join(' · ');
  const photo = person.photos?.find((p) => !p.default)?.url || person.photos?.[0]?.url;

  return {
    displayName,
    fullName: displayName === 'Unnamed Contact' ? '' : displayName,
    email,
    phone,
    street: addr?.streetAddress || '',
    suburb: addr?.extendedAddress || '',
    city: addr?.city || '',
    province: matchProvince(addr?.region || addr?.city),
    postalCode: addr?.postalCode || '',
    organization: organization || undefined,
    birthday: birthday || undefined,
    gender: gender || undefined,
    photoUrl: photo,
  };
}
