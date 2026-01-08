(async () => {
  const base = process.env.BASE_URL || "http://localhost:5000";
  const endpoints = ["/", "/health"];
  let failed = false;

  console.log(`Running backend smoke tests against ${base}`);

  for (const ep of endpoints) {
    const url = base + ep;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        console.error(`FAIL: ${ep} returned status ${res.status}`);
        failed = true;
      } else {
        const body = await res.json();
        console.log(`OK: ${ep} ->`, JSON.stringify(body));
      }
    } catch (err) {
      console.error(`ERROR: ${ep} ->`, err.message);
      failed = true;
    }
  }

  if (failed) {
    console.error("One or more backend checks failed.");
    console.error(
      "Ensure the backend server is running (e.g., `npm run dev` in the backend) and re-run `npm test`"
    );
    process.exit(1);
  }

  console.log("All backend checks passed.");
  process.exit(0);
})();
