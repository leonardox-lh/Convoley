-- Names already in lists get the same casing new sign-ups get ("juan PÉREZ" -> "Juan Pérez").
UPDATE "Registration"
SET "firstName" = initcap(regexp_replace(btrim("firstName"), '\s+', ' ', 'g')),
    "lastName" = initcap(regexp_replace(btrim("lastName"), '\s+', ' ', 'g'));
