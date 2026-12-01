/** The visitor's own IPO alert settings, as returned by GET /api/ipo/me. Shared by server and client code. */
export type IpoMe =
  | { signedIn: false; alertsEnabled: boolean }
  | {
      signedIn: true;
      alertsEnabled: boolean;
      email: string | null;
      emailConfirmed: boolean;
      daily: { enabled: boolean; includeSme: boolean } | null;
      watched: { ipoId: string; ipoName: string }[];
    };
