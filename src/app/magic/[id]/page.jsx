import React from "react";
import { MAGIC_IDS } from "@/config/magic-registry";
import MagicClient from "./MagicClient";

export function generateStaticParams() {
  return MAGIC_IDS.map((id) => ({
    id: id,
  }));
}

export const dynamicParams = false;

export default async function MagicDynamicPage({ params }) {
  const { id } = await params;
  
  return <MagicClient id={id} />;
}
