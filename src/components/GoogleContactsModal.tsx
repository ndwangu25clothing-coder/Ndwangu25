import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Edit3,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  createGoogleContact,
  deleteGoogleContact,
  extractDeliveryFromPerson,
  fetchGoogleContactsBundle,
  fetchMyGoogleProfile,
  searchGoogleContacts,
  updateGoogleContact,
  type ContactFormInput,
  type GooglePerson,
} from '../utils/googleContacts';
import { GoogleSignInButton } from './GoogleSignInButton';
import { TricoloreBar } from './BrandMark';

type ContactTab = 'contacts' | 'other' | 'directory';

type PendingMutation =
  | { type: 'create'; payload: ContactFormInput }
  | { type: 'update'; resourceName: string; etag?: string; label: string; payload: ContactFormInput }
  | { type: 'delete'; resourceName: string; label: string };

interface GoogleContactsModalProps {
  isOpen: boolean;
  onClose: () => void;
  accessToken: string | null;
  connectedEmail?: string | null;
  onConnectGoogle: () => Promise<void>;
  onDisconnectGoogle: () => Promise<void>;
  onTokenExpired: () => void;
  isConnecting: boolean;
  authError: string | null;
  selectLabel?: string;
  onSelectPerson?: (details: ReturnType<typeof extractDeliveryFromPerson>) => void;
  initialDraft?: Partial<ContactFormInput> | null;
}

const EMPTY_FORM: ContactFormInput = {
  givenName: '',
  familyName: '',
  email: '',
  phone: '',
  streetAddress: '',
  city: '',
  region: '',
  postalCode: '',
  organization: '',
  jobTitle: '',
};

export const GoogleContactsModal: React.FC<GoogleContactsModalProps> = ({
  isOpen,
  onClose,
  accessToken,
  connectedEmail,
  onConnectGoogle,
  onDisconnectGoogle,
  onTokenExpired,
  isConnecting,
  authError,
  selectLabel = 'Use Address',
  onSelectPerson,
  initialDraft,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [myProfile, setMyProfile] = useState<GooglePerson | null>(null);
  const [connections, setConnections] = useState<GooglePerson[]>([]);
  const [otherContacts, setOtherContacts] = useState<GooglePerson[]>([]);
  const [directoryPeople, setDirectoryPeople] = useState<GooglePerson[]>([]);
  const [searchResults, setSearchResults] = useState<GooglePerson[] | null>(null);

  const [activeTab, setActiveTab] = useState<ContactTab>('contacts');
  const [searchQuery, setSearchQuery] = useState('');

  // Create / Edit state
  const [editorMode, setEditorMode] = useState<'create' | 'edit' | null>(null);
  const [editingTarget, setEditingTarget] = useState<{ resourceName: string; etag?: string } | null>(null);
  const [formState, setFormState] = useState<ContactFormInput>(EMPTY_FORM);

  // Explicit user confirmation dialog state for create / update / delete
  const [pendingMutation, setPendingMutation] = useState<PendingMutation | null>(null);
  const [mutating, setMutating] = useState(false);

  const loadData = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const [profile, bundle] = await Promise.all([
        fetchMyGoogleProfile(accessToken),
        fetchGoogleContactsBundle(accessToken),
      ]);
      setMyProfile(profile);
      setConnections(bundle.connections);
      setOtherContacts(bundle.otherContacts);
      setDirectoryPeople(bundle.directoryPeople);
      setSearchResults(null);
    } catch (err) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        onTokenExpired();
        setError('Your Google session expired. Please sign in with Google again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load Google Contacts.');
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken, onTokenExpired]);

  useEffect(() => {
    if (isOpen && accessToken) {
      loadData();
    }
  }, [isOpen, accessToken, loadData]);

  useEffect(() => {
    if (isOpen && initialDraft) {
      setEditorMode('create');
      setEditingTarget(null);
      setFormState({
        ...EMPTY_FORM,
        ...initialDraft,
      });
    } else if (!isOpen) {
      setEditorMode(null);
      setEditingTarget(null);
      setPendingMutation(null);
      setNotice(null);
      setError(null);
    }
  }, [isOpen, initialDraft]);

  useEffect(() => {
    if (!isOpen || !accessToken) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const matches = await searchGoogleContacts(accessToken, trimmed);
        setSearchResults(matches);
      } catch {
        // Fallback to local filter if search endpoint returns empty/rate limit
        setSearchResults(null);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [searchQuery, accessToken, isOpen]);

  const displayedList = useMemo(() => {
    const queryLower = searchQuery.trim().toLowerCase();
    const baseList =
      activeTab === 'contacts'
        ? searchResults !== null
          ? searchResults
          : connections
        : activeTab === 'other'
        ? otherContacts
        : directoryPeople;

    if (!queryLower || (activeTab === 'contacts' && searchResults !== null)) {
      return baseList;
    }

    return baseList.filter((person) => {
      const details = extractDeliveryFromPerson(person);
      return (
        details.displayName.toLowerCase().includes(queryLower) ||
        (details.email || '').toLowerCase().includes(queryLower) ||
        (details.phone || '').toLowerCase().includes(queryLower) ||
        (details.organization || '').toLowerCase().includes(queryLower)
      );
    });
  }, [activeTab, connections, otherContacts, directoryPeople, searchQuery, searchResults]);

  if (!isOpen) return null;

  const openCreateEditor = () => {
    setEditorMode('create');
    setEditingTarget(null);
    setFormState(EMPTY_FORM);
    setError(null);
  };

  const openEditEditor = (person: GooglePerson) => {
    const nameObj = person.names?.[0];
    const addrObj = person.addresses?.[0];
    const orgObj = person.organizations?.[0];
    const fallbackParts = (nameObj?.displayName || '').trim().split(/\s+/);
    setEditorMode('edit');
    setEditingTarget({ resourceName: person.resourceName, etag: person.etag });
    setFormState({
      givenName: nameObj?.givenName || fallbackParts[0] || '',
      familyName: nameObj?.familyName || fallbackParts.slice(1).join(' ') || '',
      email: person.emailAddresses?.[0]?.value || '',
      phone: person.phoneNumbers?.[0]?.value || '',
      streetAddress: addrObj?.streetAddress || '',
      city: addrObj?.city || '',
      region: addrObj?.region || '',
      postalCode: addrObj?.postalCode || '',
      organization: orgObj?.name || '',
      jobTitle: orgObj?.title || '',
    });
    setError(null);
  };

  const handleEditorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.givenName.trim() && !formState.familyName.trim()) {
      setError('Please enter at least a first or last name.');
      return;
    }

    const fullLabel =
      [formState.givenName.trim(), formState.familyName.trim()].filter(Boolean).join(' ') ||
      formState.email.trim() ||
      'Contact';

    if (editorMode === 'edit' && editingTarget) {
      setPendingMutation({
        type: 'update',
        resourceName: editingTarget.resourceName,
        etag: editingTarget.etag,
        label: fullLabel,
        payload: { ...formState },
      });
    } else {
      setPendingMutation({
        type: 'create',
        payload: { ...formState },
      });
    }
  };

  const handleRequestDelete = (person: GooglePerson) => {
    const details = extractDeliveryFromPerson(person);
    setPendingMutation({
      type: 'delete',
      resourceName: person.resourceName,
      label: details.displayName,
    });
  };

  const executePendingMutation = async () => {
    if (!pendingMutation || !accessToken) return;
    setMutating(true);
    setError(null);
    setNotice(null);

    try {
      if (pendingMutation.type === 'create') {
        const created = await createGoogleContact(accessToken, pendingMutation.payload);
        setConnections((prev) => [created, ...prev]);
        setNotice(`Saved "${extractDeliveryFromPerson(created).displayName}" to Google Contacts.`);
        setEditorMode(null);
        setFormState(EMPTY_FORM);
      } else if (pendingMutation.type === 'update') {
        const updated = await updateGoogleContact(
          accessToken,
          pendingMutation.resourceName,
          pendingMutation.etag,
          pendingMutation.payload
        );
        setConnections((prev) =>
          prev.map((item) => (item.resourceName === pendingMutation.resourceName ? updated : item))
        );
        setNotice(`Updated "${extractDeliveryFromPerson(updated).displayName}" in Google Contacts.`);
        setEditorMode(null);
        setEditingTarget(null);
      } else if (pendingMutation.type === 'delete') {
        await deleteGoogleContact(accessToken, pendingMutation.resourceName);
        setConnections((prev) =>
          prev.filter((item) => item.resourceName !== pendingMutation.resourceName)
        );
        setNotice(`Deleted "${pendingMutation.label}" from Google Contacts.`);
      }
      setPendingMutation(null);
    } catch (err) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        onTokenExpired();
        setPendingMutation(null);
        setError('Your Google session expired. Please sign in again.');
      } else {
        setError(err instanceof Error ? err.message : 'Google Contacts update failed.');
        setPendingMutation(null);
      }
    } finally {
      setMutating(false);
    }
  };

  const profileDetails = myProfile ? extractDeliveryFromPerson(myProfile) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-contacts-modal-title"
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl border border-zinc-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#0A0A0B] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <TricoloreBar className="h-1 w-12" />
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#008C45] shrink-0" />
              <h2 id="google-contacts-modal-title" className="font-display text-xl sm:text-2xl font-extrabold truncate">
                Google Contacts &amp; Profile Sync
              </h2>
            </div>
            {connectedEmail && (
              <p className="text-xs text-zinc-400 truncate">Connected as {connectedEmail}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Google Contacts modal"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-zinc-900 text-zinc-300 hover:text-white border border-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {(error || authError) && (
            <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-[#CD212A]/30 text-xs text-[#CD212A]">
              {error || authError}
            </div>
          )}

          {notice && (
            <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-[#008C45]/30 text-xs text-[#008C45] font-medium flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {!accessToken ? (
            <div className="py-8 px-4 text-center space-y-5 border border-zinc-200 rounded-2xl bg-zinc-50/70">
              <div className="w-14 h-14 mx-auto rounded-full bg-white border border-zinc-200 flex items-center justify-center text-[#008C45] shadow-xs">
                <Users className="w-6 h-6" />
              </div>
              <div className="space-y-2 max-w-md mx-auto">
                <h3 className="font-display text-2xl font-bold text-[#0A0A0B]">
                  Connect Your Google Contacts
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  Sign in with Google to autofill your delivery address, pick a gift recipient from your contacts, or save and organize your NDWANGU 2.5 contacts.
                </p>
              </div>
              <div className="flex justify-center">
                <GoogleSignInButton
                  onClick={onConnectGoogle}
                  disabled={isConnecting}
                  label={isConnecting ? 'Connecting...' : 'Sign in with Google'}
                />
              </div>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openCreateEditor}
                    className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 rounded-xl bg-[#008C45] text-white text-xs font-semibold hover:bg-[#007338] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Contact</span>
                  </button>
                  <button
                    type="button"
                    onClick={loadData}
                    disabled={loading}
                    className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:border-[#0A0A0B] disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onDisconnectGoogle}
                  className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-[#CD212A] hover:bg-red-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Disconnect Google</span>
                </button>
              </div>

              {/* Create / Edit Contact Form */}
              {editorMode && (
                <form
                  onSubmit={handleEditorSubmit}
                  className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[#0A0A0B]">
                      {editorMode === 'edit' ? 'Edit Google Contact' : 'Save to Google Contacts'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setEditorMode(null);
                        setEditingTarget(null);
                      }}
                      className="text-xs font-semibold text-zinc-500 hover:text-[#0A0A0B]"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="First Name *"
                      value={formState.givenName}
                      onChange={(e) => setFormState((s) => ({ ...s, givenName: e.target.value }))}
                      className="min-h-[42px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                    />
                    <input
                      type="text"
                      placeholder="Last Name"
                      value={formState.familyName}
                      onChange={(e) => setFormState((s) => ({ ...s, familyName: e.target.value }))}
                      className="min-h-[42px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                    />
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={formState.email}
                      onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                      className="min-h-[42px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                    />
                    <input
                      type="tel"
                      placeholder="Phone (+27 ...)"
                      value={formState.phone}
                      onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                      className="min-h-[42px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                    />
                    <input
                      type="text"
                      placeholder="Street Address"
                      value={formState.streetAddress}
                      onChange={(e) => setFormState((s) => ({ ...s, streetAddress: e.target.value }))}
                      className="sm:col-span-2 min-h-[42px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                    />
                    <input
                      type="text"
                      placeholder="City"
                      value={formState.city}
                      onChange={(e) => setFormState((s) => ({ ...s, city: e.target.value }))}
                      className="min-h-[42px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Province"
                        value={formState.region}
                        onChange={(e) => setFormState((s) => ({ ...s, region: e.target.value }))}
                        className="min-h-[42px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                      />
                      <input
                        type="text"
                        placeholder="Postal Code"
                        value={formState.postalCode}
                        onChange={(e) => setFormState((s) => ({ ...s, postalCode: e.target.value }))}
                        className="min-h-[42px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm font-mono-num focus:outline-none focus:border-[#0A0A0B]"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Company / Organization"
                      value={formState.organization}
                      onChange={(e) => setFormState((s) => ({ ...s, organization: e.target.value }))}
                      className="min-h-[42px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                    />
                    <input
                      type="text"
                      placeholder="Role / Title"
                      value={formState.jobTitle}
                      onChange={(e) => setFormState((s) => ({ ...s, jobTitle: e.target.value }))}
                      className="min-h-[42px] px-3 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0A0A0B] text-white text-xs font-semibold hover:bg-[#008C45] transition-colors"
                    >
                      {editorMode === 'edit' ? 'Review & Update Contact' : 'Review & Save Contact'}
                    </button>
                  </div>
                </form>
              )}

              {/* My Google Profile Card */}
              {profileDetails && (
                <div className="bg-zinc-950 text-white rounded-2xl p-4 sm:p-5 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    {profileDetails.photoUrl ? (
                      <img
                        src={profileDetails.photoUrl}
                        alt={profileDetails.displayName}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-full object-cover border border-zinc-700 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center text-white font-bold shrink-0">
                        {profileDetails.displayName.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#008C45]/20 text-[#008C45] border border-[#008C45]/40">
                          My Google Profile
                        </span>
                        <span className="text-sm font-bold text-white truncate">
                          {profileDetails.displayName}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                        {profileDetails.email && <span>{profileDetails.email}</span>}
                        {profileDetails.phone && <span className="font-mono-num">{profileDetails.phone}</span>}
                        {profileDetails.organization && <span>{profileDetails.organization}</span>}
                        {profileDetails.birthday && <span>DOB: {profileDetails.birthday}</span>}
                        {profileDetails.gender && <span>{profileDetails.gender}</span>}
                      </div>
                      {(profileDetails.street || profileDetails.city) && (
                        <p className="text-xs text-zinc-300">
                          {[profileDetails.street, profileDetails.city, profileDetails.province, profileDetails.postalCode]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                  {onSelectPerson && myProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPerson(extractDeliveryFromPerson(myProfile));
                        onClose();
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#008C45] text-white text-xs font-semibold hover:bg-[#007338] transition-colors shrink-0 inline-flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Use My Profile</span>
                    </button>
                  )}
                </div>
              )}

              {/* Search + Tabs */}
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Google Contacts by name, email, or number..."
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('contacts')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      activeTab === 'contacts'
                        ? 'bg-[#0A0A0B] text-white border-[#0A0A0B]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    Saved Contacts ({connections.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('other')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      activeTab === 'other'
                        ? 'bg-[#0A0A0B] text-white border-[#0A0A0B]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    Other Contacts ({otherContacts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('directory')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      activeTab === 'directory'
                        ? 'bg-[#0A0A0B] text-white border-[#0A0A0B]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    Workspace Directory ({directoryPeople.length})
                  </button>
                </div>
              </div>

              {/* Contacts List */}
              {loading ? (
                <div className="py-12 text-center text-sm text-zinc-500">
                  Loading your Google Contacts...
                </div>
              ) : displayedList.length === 0 ? (
                <div className="py-10 text-center text-sm text-zinc-500 border border-dashed border-zinc-200 rounded-2xl">
                  No contacts found in this view.
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-2xl overflow-hidden">
                  {displayedList.map((person) => {
                    const details = extractDeliveryFromPerson(person);
                    const isMutable = person.source === 'contacts';
                    return (
                      <div
                        key={person.resourceName}
                        className="p-4 bg-white hover:bg-zinc-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          {details.photoUrl ? (
                            <img
                              src={details.photoUrl}
                              alt={details.displayName}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-full object-cover border border-zinc-200 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center text-sm font-bold text-[#0A0A0B] shrink-0">
                              {details.displayName.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-bold text-[#0A0A0B] truncate">{details.displayName}</p>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600">
                              {details.email && (
                                <span className="inline-flex items-center gap-1">
                                  <Mail className="w-3 h-3 text-zinc-400" />
                                  <span className="truncate max-w-[200px]">{details.email}</span>
                                </span>
                              )}
                              {details.phone && (
                                <span className="inline-flex items-center gap-1 font-mono-num">
                                  <Phone className="w-3 h-3 text-zinc-400" />
                                  <span>{details.phone}</span>
                                </span>
                              )}
                              {details.organization && (
                                <span className="inline-flex items-center gap-1">
                                  <Building2 className="w-3 h-3 text-zinc-400" />
                                  <span>{details.organization}</span>
                                </span>
                              )}
                            </div>
                            {(details.street || details.city) && (
                              <p className="text-xs text-zinc-500 inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-[#008C45] shrink-0" />
                                <span>
                                  {[details.street, details.city, details.province, details.postalCode]
                                    .filter(Boolean)
                                    .join(', ')}
                                </span>
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {onSelectPerson && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectPerson(details);
                                onClose();
                              }}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0A0A0B] text-white text-xs font-semibold hover:bg-[#008C45] transition-colors"
                            >
                              {selectLabel}
                            </button>
                          )}
                          {isMutable && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditEditor(person)}
                                aria-label={`Edit ${details.displayName}`}
                                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 hover:text-[#0A0A0B] hover:border-[#0A0A0B]"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRequestDelete(person)}
                                aria-label={`Delete ${details.displayName}`}
                                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white text-[#CD212A] hover:bg-red-50 hover:border-[#CD212A]/40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Mandatory Explicit Confirmation Dialog for Mutating / Destructive Operations */}
        {pendingMutation && (
          <div className="absolute inset-0 z-10 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-2xl border border-zinc-200 shadow-2xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    pendingMutation.type === 'delete'
                      ? 'bg-red-50 text-[#CD212A]'
                      : 'bg-emerald-50 text-[#008C45]'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-xl font-bold text-[#0A0A0B]">
                    {pendingMutation.type === 'delete'
                      ? 'Delete Google Contact?'
                      : pendingMutation.type === 'update'
                      ? 'Update Google Contact?'
                      : 'Save New Google Contact?'}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                    {pendingMutation.type === 'delete' &&
                      `Are you sure you want to permanently delete "${pendingMutation.label}" from your Google Contacts? This action cannot be undone.`}
                    {pendingMutation.type === 'update' &&
                      `Confirm updating "${pendingMutation.label}" in your Google Contacts with the edited phone, email, and address details.`}
                    {pendingMutation.type === 'create' &&
                      `Confirm saving "${
                        [pendingMutation.payload.givenName, pendingMutation.payload.familyName]
                          .filter(Boolean)
                          .join(' ') || pendingMutation.payload.email
                      }" to your Google Contacts.`}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={mutating}
                  onClick={() => setPendingMutation(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:border-[#0A0A0B]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={mutating}
                  onClick={executePendingMutation}
                  className={`min-h-[42px] px-5 py-2 rounded-xl text-xs font-semibold text-white transition-colors ${
                    pendingMutation.type === 'delete'
                      ? 'bg-[#CD212A] hover:bg-red-700'
                      : 'bg-[#008C45] hover:bg-[#007338]'
                  }`}
                >
                  {mutating
                    ? 'Applying...'
                    : pendingMutation.type === 'delete'
                    ? 'Confirm Delete'
                    : pendingMutation.type === 'update'
                    ? 'Confirm Update'
                    : 'Confirm Save'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
