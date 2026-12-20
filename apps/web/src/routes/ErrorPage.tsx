import { isRouteErrorResponse, Link, useRouteError } from "react-router";

import { LINK } from "../lib/link";
import { PageTitle } from "../lib/title";

export function ErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : "Unknown error";

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4">
      <PageTitle title="Something went wrong" />
      <h1 className="text-3xl font-semibold">Something went wrong</h1>
      <p className="text-gray-600">{message}</p>
      <Link to="/" className={LINK}>
        Go home
      </Link>
    </div>
  );
}
