import VerificationBadge from './VerificationBadge';

export default function ProfileHeader({ profile, editMode, onChange }) {
  if (!editMode) {
    return (
      <header className="flex flex-col gap-6 border-b border-rule pb-8 md:flex-row md:items-end md:justify-between flex-1">
        <div className="flex items-center gap-5">
          <Avatar profile={profile} />
          <div>
            <p className="section-eyebrow mb-1">Freelancer Dossier</p>
            <h1 className="font-display text-4xl font-semibold leading-tight text-ink">
              {profile.fullName}
            </h1>
            <p className="font-body text-lg text-ink/70">{profile.title}</p>
            {profile.location && (
              <p className="mt-1 font-mono text-xs uppercase tracking-wide text-ink/50">
                {profile.location}
              </p>
            )}
          </div>
        </div>
        <VerificationBadge verification={profile.verification} />
      </header>
    );
  }

  return (
    <header className="flex flex-col gap-4 border-b border-rule pb-8 flex-1">
      <p className="section-eyebrow">Freelancer Dossier</p>
      <div className="flex items-center gap-5">
        <Avatar profile={profile} />
        <div className="flex-1 space-y-2">
          <input
            value={profile.fullName || ''}
            onChange={(e) => onChange('fullName', e.target.value)}
            placeholder="Full name"
            className="w-full max-w-sm border border-rule bg-paper px-3 py-2 font-display text-xl font-semibold"
          />
          <input
            value={profile.title || ''}
            onChange={(e) => onChange('title', e.target.value)}
            placeholder="Title, e.g. Full-Stack Developer"
            className="w-full max-w-sm border border-rule bg-paper px-3 py-2 font-body text-sm"
          />
          <div className="flex gap-2">
            <input
              value={profile.location || ''}
              onChange={(e) => onChange('location', e.target.value)}
              placeholder="Location"
              className="w-full max-w-[12rem] border border-rule bg-paper px-3 py-2 font-mono text-xs"
            />
            <input
              value={profile.avatarUrl || ''}
              onChange={(e) => onChange('avatarUrl', e.target.value)}
              placeholder="Avatar image URL"
              className="w-full max-w-sm border border-rule bg-paper px-3 py-2 font-mono text-xs"
            />
          </div>
        </div>
      </div>
    </header>
  );
}

function Avatar({ profile }) {
  return (
    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-ink/10 bg-parchment">
      {profile.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profile.avatarUrl} alt={profile.fullName} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-display text-3xl text-ink/30">
          {profile.fullName?.[0] ?? '?'}
        </div>
      )}
    </div>
  );
}
