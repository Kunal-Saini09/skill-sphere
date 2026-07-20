'use client';

import { useEffect, useState } from 'react';
import ProfileHeader from './ProfileHeader';
import SkillsSection from './SkillsSection';
import PortfolioGallery from './PortfolioGallery';
import ResumeUpload from './ResumeUpload';
import Certifications from './Certifications';
import ExperienceTimeline from './ExperienceTimeline';
import AvailabilityCalendar from './AvailabilityCalendar';
import PricingSection from './PricingSection';

export default function ProfileView({ initialProfile }) {
  const [saved, setSaved] = useState(initialProfile); // last confirmed-saved state
  const [draft, setDraft] = useState(initialProfile);  // working copy while editing

  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  // Reset local state if the upstream profile object changes (e.g., user switched)
  // Note: lint rule disallows state updates in effects; remove this reset.
  // The dashboard pages provide stable `initialProfile` for the session.
  // useEffect(() => {
  //   setSaved(initialProfile);
  //   setDraft(initialProfile);
  //   setEditMode(false);
  //   setJustSaved(false);
  //   setError('');
  // }, [initialProfile]);

  const profile = editMode ? draft : saved;



  function updateField(key, value) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function enterEditMode() {
    setDraft(saved);
    setEditMode(true);
    setError('');
    setJustSaved(false);
  }

  function cancelEdit() {
    setDraft(saved);
    setEditMode(false);
    setError('');
  }

  async function saveChanges() {
    setSaving(true);
    setError('');
    try {
      // Strip fields Mongo/mongoose manages itself before sending a full overwrite.
      const { _id, __v, createdAt, updatedAt, ...payload } = draft;
      const res = await fetch(`/api/profile/${saved.username}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      setSaved(data);
      setDraft(data);
      setEditMode(false);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Portfolio/resume uploads write straight to MongoDB via their own upload
  // routes, so their response always replaces both saved + draft.
  function handleUploaded(updatedProfile) {
    setSaved(updatedProfile);
    setDraft(updatedProfile);
  }

  return (
    <div className="mx-auto max-w-screen px-50 py-12 pb-28">
      <div className="flex items-start justify-between gap-4">
        <ProfileHeader
          profile={profile}
          editMode={editMode}
          onChange={updateField}
        />
        {!editMode && (
          <button
            onClick={enterEditMode}
            className="shrink-0 border rounded-xl border-ink font-mono text-xs uppercase tracking-wide px-4 py-2 hover:bg-black hover:text-white transition-colors"
          >
            Edit profile
          </button>
        )}
      </div>

      {editMode ? (
        <textarea
          value={profile.bio || ''}
          onChange={(e) => updateField('bio', e.target.value)}
          placeholder="Short bio"
          rows={3}
          className="mt-8 w-full max-w-2xl border border-rule bg-paper px-3 py-2 text-base font-body leading-relaxed"
        />
      ) : (
        profile.bio && (
          <p className="font-body text-base leading-relaxed text-ink/80 max-w-2xl mt-8">
            {profile.bio}
          </p>
        )
      )}

      <div className="mt-14 grid gap-14 md:grid-cols-[minmax(0,1fr)_20rem] px-30">
        <div className="space-y-14 md:order-1">
          <SkillsSection
            skills={profile.skills}
            editMode={editMode}
            onChange={(skills) => updateField('skills', skills)}
          />
          <div className="rule-divider" />
          <PortfolioGallery
            username={profile.username}
            items={profile.portfolio}
            editMode={editMode}
            onChange={(portfolio) => updateField('portfolio', portfolio)}
            onUploaded={handleUploaded}
          />
          <div className="rule-divider" />
          <ExperienceTimeline
            items={profile.experience}
            editMode={editMode}
            onChange={(experience) => updateField('experience', experience)}
          />
          <div className="rule-divider" />
          <ResumeUpload
            username={profile.username}
            resume={profile.resume}
            onUploaded={handleUploaded}
          />
          <div className="rule-divider" />
          <Certifications
            items={profile.certifications}
            editMode={editMode}
            onChange={(certifications) => updateField('certifications', certifications)}
          />
          <div className="rule-divider" />
          <PricingSection
            pricing={profile.pricing}
            editMode={editMode}
            onChange={(pricing) => updateField('pricing', pricing)}
          />
          <div className="rule-divider" />
          <AvailabilityCalendar
            slots={profile.availability}
            editMode={editMode}
            onChange={(availability) => updateField('availability', availability)}
          />
        </div>

        <aside className="space-y-8 md:order-2">


        </aside>
      </div>

      {editMode && (
        <div className="fixed inset-x-0 bottom-0 border-t border-rule bg-paper/95 backdrop-blur px-6 py-4">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <p className="font-mono text-xs text-ink/50">
              {error ? <span className="text-clay">{error}</span> : 'Editing — changes save all at once.'}
            </p>
            <div className="flex gap-3">
              <button
                onClick={cancelEdit}
                disabled={saving}
                className="font-mono text-xs uppercase tracking-wide px-4 py-2 border border-rule text-ink/60 hover:bg-parchment"
              >
                Cancel
              </button>
              <button
                onClick={saveChanges}
                disabled={saving}
                className="font-mono text-xs uppercase tracking-wide px-5 py-2 bg-teal text-paper disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {justSaved && !editMode && (
        <div className="fixed bottom-6 right-6 bg-ink text-paper font-mono text-xs uppercase tracking-wide px-4 py-2">
          Profile saved
        </div>
      )}
    </div>
  );
}
