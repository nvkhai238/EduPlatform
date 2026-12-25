import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/** Scrolls to the element when the URL ends in #id; needed because the content loads after navigation. */
export function useHashTarget<T extends HTMLElement>(id: string) {
  const ref = useRef<T>(null);
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash === `#${id}`) ref.current?.scrollIntoView();
  }, [hash, id, key]);
  return ref;
}
