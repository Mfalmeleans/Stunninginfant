/**
 * Client-safe constants for Infant's chat surface. No server imports here:
 * the chat UI is a client component and must not pull in pg.
 */

export const INFANT_GREETING =
  "Hi, I'm Infant, Stunning Infant's AI project assistant. What are you looking to build: a website, a SaaS product, an online store, a mobile app, or something else?";

export const INFANT_CHIPS = [
  "A website",
  "A SaaS product",
  "An online store",
  "A mobile app",
  "Something else",
];

export const INFANT_NOT_CONFIGURED =
  "Infant isn't switched on yet. Use the contact form and Macleans will reply directly.";
