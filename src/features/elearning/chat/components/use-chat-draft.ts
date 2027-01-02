import { useRef, useState, type ChangeEvent } from "react";
import { useMutation } from "@tanstack/react-query";

import { ApiClientError } from "@/lib/api-client/errors";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { QuizImageRejectedError } from "@/lib/media/quiz-image";

import { uploadChatImage } from "../api/chat-media";

export const MAX_BODY = 4000;
export const MAX_IMAGES = 3;

type Payload = { body: string; attachmentIds: string[]; idempotencyKey: string };

/** The server refused the text, so sending the same again cannot work. `message` is already reworded on student screens. */
const isBannedWord = (error: unknown) => error instanceof ApiClientError && error.serverMessage.includes("CHAT_BANNED_WORD");

/** A text + images draft and its send, shared by the composer and the bug report: retries, limits and error text. */
export function useChatDraft<T>(portal: GraphQlPortal, deliver: (payload: Payload) => Promise<T>, onSent: (result: T) => void) {
  const [text, setText] = useState("");
  const [images, setImages] = useState<File[]>([]);
  // Kept while the same draft is retried, so a send whose response was lost is not stored twice.
  const key = useRef<string | null>(null);
  const body = text.trim();

  const send = useMutation({
    meta: { silent: true },
    mutationFn: async () => {
      key.current ??= crypto.randomUUID();
      const idempotencyKey = key.current;
      const attachmentIds = await Promise.all(images.map((file) => uploadChatImage(portal, file)));
      return deliver({ body, attachmentIds, idempotencyKey });
    },
    onSuccess: (result) => {
      key.current = null;
      setText("");
      setImages([]);
      onSent(result);
    },
  });

  const edit = (change: () => void) => {
    key.current = null; // a different message
    send.reset();
    change();
  };

  return {
    text,
    body,
    images,
    tooLong: body.length > MAX_BODY,
    imagesFull: images.length >= MAX_IMAGES,
    pending: send.isPending,
    errorText: send.isError ? (send.error instanceof QuizImageRejectedError ? send.error.message : isBannedWord(send.error) ? "Tin có từ không phù hợp, em sửa lại nhé." : "Chưa gửi được. Bấm gửi để thử lại.") : null,
    submit: () => send.mutate(),
    setText: (value: string) => edit(() => setText(value)),
    removeImage: (index: number) => edit(() => setImages(images.filter((_, i) => i !== index))),
    pickImages: (event: ChangeEvent<HTMLInputElement>) => {
      const picked = Array.from(event.target.files ?? []);
      event.target.value = "";
      edit(() => setImages([...images, ...picked].slice(0, MAX_IMAGES)));
    },
  };
}
