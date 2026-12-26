import { LocalRouter } from "compose-typescript";

/** Goes to a page from code. The router wants the whole address here, with the folder that the site is in, while a Link adds that itself. */
export const rememberNavigate = (): ((href: string, options?: { replace?: boolean }) => void) => {
  const router = LocalRouter.current;
  return (href, options) => router.navigate(router.href(href), options);
};
