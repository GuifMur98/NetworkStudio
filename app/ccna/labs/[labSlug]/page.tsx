import { notFound } from "next/navigation";
import { getLab, getAllLabs } from "@/lib/content";
import { LabClientStudio } from "./LabClientStudio";

interface Props {
  params: Promise<{
    labSlug: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function LabStudioPage({ params }: Props) {
  const { labSlug } = await params;
  const lab = getLab(labSlug);
  if (!lab) notFound();

  const allLabs = getAllLabs();
  const currentIdx = allLabs.findIndex((l) => l.slug === labSlug);
  const prevLab = currentIdx > 0 ? allLabs[currentIdx - 1] : null;
  const nextLab = currentIdx < allLabs.length - 1 ? allLabs[currentIdx + 1] : null;

  return (
    <LabClientStudio
      lab={lab}
      prevLab={prevLab ? { slug: prevLab.slug, title: prevLab.title } : null}
      nextLab={nextLab ? { slug: nextLab.slug, title: nextLab.title } : null}
    />
  );
}
