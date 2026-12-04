
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

type RouteContext = {
  params: Promise<{
    meetingId: string;
  }>;
};

// Retrieve complete meeting details
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { meetingId } = await context.params;

    // 1. Fetch meeting information
    const { data: meeting, error: meetingError } =
      await supabaseAdmin
        .from("meetings")
        .select(
          "id, title, status, started_at, ended_at, duration_seconds, created_at"
        )
        .eq("id", meetingId)
        .maybeSingle();

    if (meetingError) throw meetingError;

    if (!meeting) {
      return NextResponse.json(
        { error: "Meeting not found." },
        { status: 404 }
      );
    }

    // 2. Fetch transcript segments
    const { data: segments, error: transcriptError } =
      await supabaseAdmin
        .from("transcript_segments")
        .select(
          "id, speaker_id, content, start_time, end_time, created_at"
        )
        .eq("meeting_id", meetingId)
        .order("start_time", { ascending: true });

    if (transcriptError) throw transcriptError;

    // 3. Fetch speaker information
    const speakerIds = [
      ...new Set(
        (segments || [])
          .map((segment) => segment.speaker_id)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    let speakers: {
      id: string;
      speaker_label: string;
      display_name: string | null;
    }[] = [];

    if (speakerIds.length > 0) {
      const { data, error: speakersError } = await supabaseAdmin
        .from("speakers")
        .select("id, speaker_label, display_name")
        .in("id", speakerIds);

      if (speakersError) throw speakersError;

      speakers = data || [];
    }

    const speakerMap = new Map(
      speakers.map((speaker) => [speaker.id, speaker])
    );

    const transcript = (segments || []).map((segment) => ({
      ...segment,
      speaker: segment.speaker_id
        ? speakerMap.get(segment.speaker_id) || null
        : null,
    }));

    // 4. Fetch AI summary, decisions and action items
    const { data: summary, error: summaryError } =
      await supabaseAdmin
        .from("meeting_summaries")
        .select(
          "summary, decisions, action_items, created_at, updated_at"
        )
        .eq("meeting_id", meetingId)
        .maybeSingle();

    if (summaryError) throw summaryError;

    return NextResponse.json({
      success: true,
      meeting,
      transcript,
      ai_summary: summary,
    });
  } catch (error) {
    console.error("Meeting details retrieval failed:", error);

    return NextResponse.json(
      { error: "Could not retrieve meeting details." },
      { status: 500 }
    );
  }
}

// Complete a meeting (existing functionality preserved)
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { meetingId } = await context.params;
    const body = await request.json();
    const { ownerToken } = body;

    if (
      typeof ownerToken !== "string" ||
      ownerToken.length !== 64
    ) {
      return NextResponse.json(
        { error: "Invalid ownership credentials." },
        { status: 401 }
      );
    }

    const ownerTokenHash = createHash("sha256")
      .update(ownerToken)
      .digest("hex");

    const { data: meeting, error: fetchError } =
      await supabaseAdmin
        .from("meetings")
        .select("id, status, started_at")
        .eq("id", meetingId)
        .eq("owner_token_hash", ownerTokenHash)
        .maybeSingle();

    if (fetchError) throw fetchError;

    if (!meeting) {
      return NextResponse.json(
        { error: "Meeting not found." },
        { status: 404 }
      );
    }

    if (meeting.status !== "recording") {
      return NextResponse.json(
        { error: "Meeting is already completed." },
        { status: 409 }
      );
    }

    const endedAt = new Date();
    const startedAt = new Date(meeting.started_at);

    const durationSeconds = Math.max(
      0,
      Math.floor(
        (endedAt.getTime() - startedAt.getTime()) / 1000
      )
    );

    const { data: updatedMeeting, error: updateError } =
      await supabaseAdmin
        .from("meetings")
        .update({
          status: "completed",
          ended_at: endedAt.toISOString(),
          duration_seconds: durationSeconds,
        })
        .eq("id", meetingId)
        .eq("status", "recording")
        .select("id, status, started_at, ended_at, duration_seconds")
        .single();

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      meeting: updatedMeeting,
    });
  } catch (error) {
    console.error("Meeting completion failed:", error);

    return NextResponse.json(
      { error: "Could not complete meeting." },
      { status: 500 }
    );
  }
}
