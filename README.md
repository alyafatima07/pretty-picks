# Pretty Picks — complete Supabase store

HTML, CSS and JavaScript storefront with Supabase Auth + PostgreSQL. No XAMPP, PHP or local database.

## Setup
1. Create a Supabase project.
2. In SQL Editor run the complete `supabase/schema.sql`.
3. In Project Settings / API (or Connect) copy the **Project URL** and **Publishable key** (`sb_publishable_...`). Put them in `config.js`. Never use a secret/service_role key in browser code.
4. In Authentication → Users create `admin@gmail.com` with your chosen password (the temporary password you selected was `admin123`). If email confirmation is enabled, confirm the account.
5. Copy that user's UUID and run in SQL Editor: `insert into public.admin_users(user_id) values ('PASTE-UUID-HERE');`
6. In VS Code open this folder, install Live Server, then right-click `index.html` → Open with Live Server.
7. All customers use the same `auth.html` page to sign up or log in. The site checks the allowlist and sends admins to `admin/index.html`; customers go to `account.html`.

## Features
- Responsive jewellery/nails storefront and product filters.
- Customer sign-up/login using Supabase Auth.
- Customer profile (name, phone, delivery address) and own order history.
- Checkout requires login; orders are associated with the signed-in customer.
- Admin dashboard with product create/edit/deactivate, order viewing/status changes, contact message viewing/status changes and overview.
- Contact form and starter products.
- Supabase Row Level Security: customers can read/update only their own profile and read only their own orders; admin allowlist controls store management.

## Product images
Admin product form supports direct image upload from your computer. Create a public Supabase Storage bucket named `product-images` and apply the Storage policies below. The uploaded image URL is saved automatically with the product. Images are limited to 5 MB.

Run this in Supabase SQL Editor after the main schema and after `public.is_store_admin()` exists:

```sql
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

create policy "Public can view product images" on storage.objects
for select to public using (bucket_id = 'product-images');

create policy "Admins can upload product images" on storage.objects
for insert to authenticated with check (bucket_id = 'product-images' and public.is_store_admin());

create policy "Admins can update product images" on storage.objects
for update to authenticated using (bucket_id = 'product-images' and public.is_store_admin())
with check (bucket_id = 'product-images' and public.is_store_admin());

create policy "Admins can delete product images" on storage.objects
for delete to authenticated using (bucket_id = 'product-images' and public.is_store_admin());
```

This project version expects the product active flag column to be named `is_active`, matching the existing database reported during setup.

## Go live
Deploy this folder to Netlify, Vercel or Cloudflare Pages. Add your deployed domain to Supabase Authentication → URL Configuration. Use a strong admin password before publishing. Do not share secret keys.

## Important production note
This is a functional learning/storefront starter. Before taking real payments, add a payment provider and server-side order price/stock validation, CAPTCHA/rate limiting, privacy/returns pages and operational testing.


## Dynamic product categories
1. In Supabase SQL Editor, run `supabase/categories_migration.sql` once.
2. Refresh the admin dashboard and open **Categories** to add, rename, or remove categories.
3. Add/edit products and choose a category from the dropdown.
4. The customer storefront automatically displays category filter buttons from the database.
5. A category cannot be deleted while active products are assigned to it; move those products first.
