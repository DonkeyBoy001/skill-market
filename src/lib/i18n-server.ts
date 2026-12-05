import { cookies, headers } from "next/headers";
import { dict, isLocale, LOCALE_COOKIE, LOCALE_HEADER, localeFromAcceptLanguage, type Locale } from "./i18n";

/** 当前请求的界面语言（只能在服务端组件 / Route Handler 里调用） */
export async function getLocale(): Promise<Locale> {
  const h = await headers();
  const fromUrl = h.get(LOCALE_HEADER);
  if (isLocale(fromUrl)) return fromUrl;
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  return localeFromAcceptLanguage(h.get("accept-language"));
}

export async function getDict() {
  const locale = await getLocale();
  return { locale, t: dict(locale) };
}
