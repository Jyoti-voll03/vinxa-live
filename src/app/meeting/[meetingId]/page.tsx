
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AudioLines,
  ArrowLeft,
  CalendarDays,
  Clock3,
  FileText,
  Sparkles,
  CheckCircle2,
  ListTodo,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

type TranscriptSegment = {
  id: string;
  content: string;
  start_time: number;
  end_time: number;
  speaker: {
    id: string;
    speaker_label: string;
    display_name: string | null;
  } | null;
};

type ActionItem = {
  task: string;
  owner: string | null;
  deadline: string | null;
};

type MeetingDetails = {
  meeting: {
    id: string;
    title: string;
    status: string;
    started_at: string;
    ended_at: string | null;
    duration_seconds: number | null;
  };
  transcript: TranscriptSegment[];
  ai_summary: {
    summary: string;
    decisions: string[];
    action_items: ActionItem[];
  } | null;
};

export default function MeetingDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const meetingId = params.meetingId as string;

  const [data, setData] = useState<MeetingDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchMeetingDetails() {
      try {
        setIsLoading(true);
        setError("");

        const response = await fetch(
          `/api/meetings/${meetingId}`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error || "Could not load meeting details."
          );
        }

        setData(result);
      } catch (err) {
        console.error("Meeting details error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setIsLoading(false);
      }
    }

    if (meetingId) {
      fetchMeetingDetails();
    }
  }, [meetingId]);

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  function formatTime(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  function formatDuration(seconds: number | null) {
    if (!seconds || seconds <= 0) return "Not available";

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes === 0) return `${remainingSeconds} seconds`;

    return `${minutes} min ${remainingSeconds} sec`;
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b0d12] text-white">
        <div className="text-center">
          <RefreshCw className="mx-auto mb-4 animate-spin text-violet-400" size={30} />
          <p className="text-sm text-gray-400">
            Loading meeting details...
          </p>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b0d12] px-5 text-white">
        <div className="max-w-md text-center">
          <AlertCircle className="mx-auto mb-4 text-red-400" size={34} />
          <h2 className="text-xl font-semibold">
            Unable to load meeting
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            {error || "Meeting information is unavailable."}
          </p>
          <button
            onClick={() => router.push("/")}
            className="mt-6 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium hover:bg-violet-500"
          >
            Back to dashboard
          </button>
        </div>
      </main>
    );
  }

  const { meeting, transcript, ai_summary } = data;

  return (
    <main className="min-h-screen bg-[#0b0d12] text-white">
      <header className="border-b border-white/10 bg-[#0e1016]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600">
              <AudioLines size={21} />
            </div>
            <div>
              <h1 className="font-bold">vinxa</h1>
              <p className="text-[10px] tracking-wider text-gray-500">
                LIVE WORKSPACE
              </p>
            </div>
          </div>

          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
          >
            <ArrowLeft size={17} />
            Dashboard
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-10 md:px-10">
        <button
          onClick={() => router.push("/")}
          className="mb-7 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to all meetings
        </button>

        {/* Meeting overview */}
        <section className="mb-8 rounded-2xl border border-white/10 bg-[#12151d] p-6 md:p-8">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs capitalize text-emerald-400">
              {meeting.status}
            </span>

            {ai_summary && (
              <span className="flex items-center gap-1.5 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs text-violet-300">
                <Sparkles size={13} />
                AI notes available
              </span>
            )}
          </div>

          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            {meeting.title === "Untitled Meeting"
              ? "Meeting details"
              : meeting.title}
          </h2>

          <p className="mt-3 flex items-center gap-2 text-sm text-gray-400">
            <CalendarDays size={16} />
            {formatDate(meeting.started_at)}
          </p>

          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white/5 p-4">
              <CalendarDays className="mb-3 text-violet-400" size={19} />
              <p className="text-xs text-gray-500">Meeting date</p>
              <p className="mt-1 text-sm font-medium">
                {new Date(meeting.started_at).toLocaleDateString("en-IN")}
              </p>
            </div>

            <div className="rounded-xl bg-white/5 p-4">
              <Clock3 className="mb-3 text-blue-400" size={19} />
              <p className="text-xs text-gray-500">Duration</p>
              <p className="mt-1 text-sm font-medium">
                {formatDuration(meeting.duration_seconds)}
              </p>
            </div>

            <div className="rounded-xl bg-white/5 p-4">
              <FileText className="mb-3 text-amber-400" size={19} />
              <p className="text-xs text-gray-500">Transcript segments</p>
              <p className="mt-1 text-sm font-medium">
                {transcript.length}
              </p>
            </div>
          </div>
        </section>

        {/* AI summary */}
        <section className="mb-8 rounded-2xl border border-violet-500/20 bg-[#12151d] p-6 md:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
              <Sparkles size={21} />
            </div>
            <div>
              <h3 className="text-lg font-semibold">
                AI Meeting Summary
              </h3>
              <p className="text-xs text-gray-500">
                Generated by Gemini
              </p>
            </div>
          </div>

          {ai_summary ? (
            <>
              <p className="text-sm leading-7 text-gray-300">
                {ai_summary.summary}
              </p>

              <div className="mt-8 grid gap-6 md:grid-cols-2">
                <div>
                  <h4 className="mb-3 flex items-center gap-2 font-medium">
                    <CheckCircle2 size={18} className="text-emerald-400" />
                    Key decisions
                  </h4>

                  {ai_summary.decisions?.length ? (
                    <ul className="space-y-3">
                      {ai_summary.decisions.map((decision, index) => (
                        <li
                          key={index}
                          className="rounded-lg bg-white/5 p-3 text-sm leading-6 text-gray-300"
                        >
                          {decision}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">
                      No key decisions identified in this meeting.
                    </p>
                  )}
                </div>

                <div>
                  <h4 className="mb-3 flex items-center gap-2 font-medium">
                    <ListTodo size={18} className="text-blue-400" />
                    Action items
                  </h4>

                  {ai_summary.action_items?.length ? (
                    <ul className="space-y-3">
                      {ai_summary.action_items.map((item, index) => (
                        <li
                          key={index}
                          className="rounded-lg bg-white/5 p-3"
                        >
                          <p className="text-sm leading-6 text-gray-300">
                            {item.task}
                          </p>
                          <p className="mt-2 text-xs text-gray-500">
                            Owner: {item.owner || "Not specified"}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            Deadline: {item.deadline || "Not specified"}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">
                      No action items identified in this meeting.
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-500">
              No AI summary has been generated for this meeting.
            </p>
          )}
        </section>

        {/* Full transcript */}
        <section className="rounded-2xl border border-white/10 bg-[#12151d] p-6 md:p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Full transcript</h3>
              <p className="mt-1 text-xs text-gray-500">
                Complete conversation with speaker labels and timestamps
              </p>
            </div>
            <FileText className="text-violet-400" size={22} />
          </div>

          {transcript.length > 0 ? (
            <div className="space-y-5">
              {transcript.map((segment) => (
                <div
                  key={segment.id}
                  className="flex gap-4 border-b border-white/5 pb-5 last:border-0 last:pb-0"
                >
                  <div className="w-12 shrink-0 pt-1 text-xs tabular-nums text-gray-500">
                    {formatTime(segment.start_time)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="mb-1 text-xs font-semibold text-violet-400">
                      {segment.speaker?.display_name ||
                        segment.speaker?.speaker_label ||
                        "Unknown speaker"}
                    </p>
                    <p className="text-sm leading-7 text-gray-300">
                      {segment.content}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              No transcript segments are available for this meeting.
            </p>
          )}
        </section>

        <footer className="py-8 text-center text-xs text-gray-600">
          Vinxa Live · AI meeting intelligence
        </footer>
      </div>
    </main>
  );
}
