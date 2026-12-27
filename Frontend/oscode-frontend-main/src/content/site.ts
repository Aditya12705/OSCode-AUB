import { siteData, getVisibleNavLinks } from "./site-data";

export const siteName = siteData.brand.name;
export const universityName = siteData.brand.chapter;
export const navLinks = getVisibleNavLinks();
export const joinLink = siteData.routes.join;
export const signInLink = siteData.routes.signIn;
export const socials = siteData.socials;
export const contactEmail = siteData.contactEmail;
