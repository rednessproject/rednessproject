import { useSyncExternalStore } from "react";
import { useSearchParams } from "react-router";

const EMPTY = new URLSearchParams();
const subscribe = () => () => {};

/**
 * useSearchParams for prerendered pages. Each page's HTML was rendered
 * without a query string, so while the page hydrates this returns no params
 * and the markup matches; the real params apply on the render right after.
 * On client-side navigation the params are there from the first render.
 */
export function usePrerenderedSearchParams() {
  const [params, setParams] = useSearchParams();
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return [hydrated ? params : EMPTY, setParams] as const;
}
