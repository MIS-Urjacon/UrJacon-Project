import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { canAccessPage, canWriteLeads } from "@/lib/access";
import { ChatAppError, chatAppReady, lastMessages, listChats, listMessages } from "@/lib/chatapp";

// The ChatApp page (read-only). Needs the page's access and the CHATAPP_ keys.
//   GET ?before=<lastTime>              -> { rows, next }      one page of chats, newest first
//   GET ?chat=<number@c.us>&next=<c>    -> { messages, next }  one page of a chat
//   GET ?last=<id,id,...> (up to 10)    -> { last }            the last message of those chats
export async function GET(request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!canAccessPage(user, "chatapp")) return NextResponse.json({ error: "No access to ChatApp" }, { status: 403 });
  if (!chatAppReady()) return NextResponse.json({ error: "ChatApp is not set up: add the CHATAPP_ keys." }, { status: 503 });
  const params = new URL(request.url).searchParams;
  const chat = params.get("chat");
  const isChat = (id) => /^\d{6,20}@c\.us$/.test(id);
  try {
    const last = params.get("last");
    if (last) return NextResponse.json({ last: await lastMessages(last.split(",").filter(isChat).slice(0, 10)) });
    if (chat) {
      if (!isChat(chat)) return NextResponse.json({ error: "Unknown chat" }, { status: 400 });
      const next = params.get("next") || "";
      return NextResponse.json(await listMessages(chat, /^[\w,.-]{1,120}$/.test(next) ? next : ""));
    }
    const before = params.get("before") || "";
    return NextResponse.json({ ...(await listChats(/^\d{1,12}$/.test(before) ? before : "")), canAdd: canWriteLeads(user) });
  } catch (error) {
    console.error("chatapp failed:", error.message);
    return NextResponse.json({ error: error instanceof ChatAppError ? error.message : "Could not load ChatApp. Please try again." }, { status: 502 });
  }
}
