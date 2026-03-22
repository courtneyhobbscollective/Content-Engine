export default function AssistantPage() {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold text-charcoal">Assistant</h1>
      <p className="text-charcoal/70 max-w-2xl">
        A brand-aware chat assistant that uses your Brand Brain and saved assets as context (not a single giant
        prompt).
      </p>
      <div className="rounded-xl border border-charcoal/10 bg-white p-4">
        <p className="text-sm text-charcoal/70">
          Scaffolded page. Next: create chats, stream responses, and store messages in `chat_messages`.
        </p>
      </div>
    </div>
  );
}

