"use client";

import dynamic from "next/dynamic";

// Put this inside a positioned section: the [data-dots] text in that section gets spelled out of dots.
// Loaded lazily so three.js stays out of the first page load.
export default dynamic(() => import("./DotTextCanvas"), { ssr: false });
