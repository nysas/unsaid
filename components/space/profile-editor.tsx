"use client";

import { AtSign, Pencil } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { Dialog } from "@/components/dialog";
import { Input } from "@/components/input";
import { PrivacyWarning } from "@/components/safety";
import { AvatarPicker } from "@/components/space/avatar-picker";
import { useRun } from "@/components/space/use-run";
import { Textarea } from "@/components/textarea";
import { updateProfile } from "@/lib/actions/profile";
import { USERNAME_PATTERN } from "@/lib/validation";

/** Edit username, bio and avatar mark. The mark is independent of the username, so a rename never changes it. */
export function ProfileEditor({ username, bio, avatarSeed }: { username: string; bio: string; avatarSeed: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" size="sm" leadingIcon={<Pencil aria-hidden />} onClick={() => setOpen(true)}>
        Edit profile
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Edit your profile" description="This is what other people see. Keep it anonymous — no real names or contact details." size="lg">
        {open && <EditForm username={username} bio={bio} avatarSeed={avatarSeed} onClose={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}

function EditForm({ username, bio, avatarSeed, onClose }: { username: string; bio: string; avatarSeed: string; onClose: () => void }) {
  const [name, setName] = useState(username);
  const [about, setAbout] = useState(bio);
  const [seed, setSeed] = useState(avatarSeed);
  const [error, setError] = useState<{ message: string; field?: string }>();
  const { run, pending } = useRun();
  const nameValid = USERNAME_PATTERN.test(name);

  return (
    <form
      className="flex flex-col gap-6 pb-2"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!nameValid) return setError({ message: "Usernames are 3–24 characters: lowercase letters, numbers and underscores.", field: "username" });
        setError(undefined);
        run(() => updateProfile({ username: name, bio: about, avatarSeed: seed }), {
          onSuccess: onClose,
          onError: (message, field) => setError({ message, field }),
        });
      }}
    >
      <AvatarPicker username={name || username} initial={avatarSeed} value={seed} onChange={setSeed} />
      <Input
        label="Username"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={24}
        leading={<AtSign />}
        value={name}
        onChange={(event) => {
          setName(event.target.value.toLowerCase().replace(/\s+/g, "_"));
          setError(undefined);
        }}
        hint={name !== username ? "Changing it changes the address of your public profile." : "Lowercase letters, numbers and underscores."}
        error={error?.field === "username" ? error.message : undefined}
      />
      <div className="flex flex-col gap-2">
        <Textarea
          label="About you (optional)"
          rows={4}
          maxLength={500}
          value={about}
          onChange={(event) => {
            setAbout(event.target.value);
            setError(undefined);
          }}
          placeholder="What do you bring to a conversation?"
          error={error?.field === "bio" ? error.message : undefined}
        />
        <PrivacyWarning text={about} />
      </div>
      {error && !error.field && (
        <Callout tone="danger" role="alert">
          {error.message}
        </Callout>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" loading={pending} loadingText="Saving…">
          Save changes
        </Button>
      </div>
    </form>
  );
}
