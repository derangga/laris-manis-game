// The browsers inside other apps, where Google refuses sign-in ("disallowed_useragent"): an Android
// WebView, and the apps that name themselves. Only for a note on the card: sign-in is still tried.
const IN_APP =
  /; wv\)|FBAN|FBAV|FB_IAB|Instagram|\bLine\/|MicroMessenger|WhatsApp|BytedanceWebview|musical_ly|Snapchat|Twitter|Barcelona|trill_/;

export const isInAppBrowser = (userAgent: string) => IN_APP.test(userAgent);
