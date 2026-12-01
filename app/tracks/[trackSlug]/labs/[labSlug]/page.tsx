import { notFound } from "next/navigation";
import { getTrack, getTrackLab } from "@/lib/content";
import { LabClientStudio } from "@/app/ccna/labs/[labSlug]/LabClientStudio";

interface Props {
  params: Promise<{
    trackSlug: string;
    labSlug: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function TrackLabStudioPage({ params }: Props) {
  const { trackSlug, labSlug } = await params;
  const track = getTrack(trackSlug);
  const lab = getTrackLab(trackSlug, labSlug);
  if (!track || !lab) notFound();

  const currentIdx = track.labs.findIndex((l) => l.slug === labSlug);
  const prevLab = currentIdx > 0 ? track.labs[currentIdx - 1] : null;
  const nextLab = currentIdx < track.labs.length - 1 ? track.labs[currentIdx + 1] : null;

  return (
    <LabClientStudio
      lab={lab}
      trackTitle={track.title}
      trackHref={`/tracks/${track.slug}`}
      prevLab={prevLab ? { slug: prevLab.slug, title: prevLab.title } : null}
      nextLab={nextLab ? { slug: nextLab.slug, title: nextLab.title } : null}
    />
  );
}
