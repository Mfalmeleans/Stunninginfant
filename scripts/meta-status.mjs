/**
 * What the Meta app can and cannot do yet, from the credentials alone.
 * Run: node scripts/meta-status.mjs
 */
const id = process.env.META_APP_ID;
const secret = process.env.META_APP_SECRET;

if (!id || !secret) {
  console.error("META_APP_ID and META_APP_SECRET must be set");
  process.exit(1);
}

const base = "https://graph.facebook.com/v23.0";

const tokenRes = await fetch(
  `${base}/oauth/access_token?client_id=${id}&client_secret=${secret}&grant_type=client_credentials`,
);
const token = await tokenRes.json();
if (!token.access_token) {
  console.error("app credentials rejected:", token.error?.message ?? token);
  process.exit(1);
}

const appRes = await fetch(`${base}/${id}?fields=name,category&access_token=${token.access_token}`);
const app = await appRes.json();

const productsRes = await fetch(`${base}/${id}/products?access_token=${token.access_token}`);
const products = await productsRes.json();
const installed = (products.data ?? []).map((p) => p.name ?? p.id);

console.log(`app: ${app.name} (${app.id})`);
console.log(`products installed: ${installed.length ? installed.join(", ") : "none"}`);
if (!installed.length) {
  console.log(
    "Nothing can be authorised yet: add Facebook Login for Business, the Page use case, Instagram and Threads in the app dashboard.",
  );
}
