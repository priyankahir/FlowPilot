"use client";

import dynamic from "next/dynamic";

/** Keeps the code that talks to the API out of the page that visitors get. */
const LazyAccountActions = dynamic(() => import("./AccountActions"));

export default LazyAccountActions;
