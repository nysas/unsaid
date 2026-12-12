"use client";

import { useState } from "react";
import { ContentSafetyNotices } from "@/components/safety";
import { Textarea } from "@/components/textarea";

/** Interactive demo of the live privacy/crisis checks that run while someone writes. */
export function SafetyDemo() {
  const [text, setText] = useState("Honestly I just need someone to talk to about this. You can DM me at @quiet.notes");
  return (
    <div className="flex flex-col gap-3">
      <Textarea
        label="Try writing a question"
        hint="Nothing here is saved or sent anywhere — it’s just a demo of the checks that run as you type."
        maxLength={600}
        rows={4}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Try adding an email, phone number or @handle…"
      />
      <ContentSafetyNotices text={text} />
    </div>
  );
}
