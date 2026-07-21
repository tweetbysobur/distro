import type { Metadata } from "next";
import { FilmPlayer } from "./film-player";

export const metadata: Metadata = {
  title: "Distro — Launch Film",
  description:
    "One distribution. Hundreds of payments. One approval. The Distro launch film.",
  robots: { index: false },
};

export default function FilmPage() {
  return <FilmPlayer />;
}
