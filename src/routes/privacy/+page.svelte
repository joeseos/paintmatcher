<svelte:head>
  <title>Privacy | Paint Matcher</title>
</svelte:head>

<main>
  <h1>Privacy</h1>
  <p class="updated">For paintmatcher.app and the Paint Matcher apps for Android and iOS. Last changed on 31 December 2026.</p>

  <p>
    Paint Matcher has no accounts, no ads and no tracking. What you save stays with you, and the
    maker of Paint Matcher cannot see it.
  </p>

  <h2>Your paints, recipes, photos and name</h2>
  <p>
    They are saved on your own device: in the app, or in your browser if you use the website. To
    delete them, remove them in Paint Matcher, delete the app, or clear the website's data in your browser.
    A PDF of a recipe is made on your device too, and only goes where you send it. It shows your name if you
    filled one in on the settings page.
  </p>

  <h2>Cloud storage</h2>
  <p>
    If you choose to connect Dropbox or Google Drive, your paints, recipes, photos and name are also copied to
    your own storage there. They go straight from your device to Dropbox or Google, whose own privacy
    policies apply. Paint Matcher can only open the files that it made. The access is kept on your device,
    and you can end it with Disconnect on the settings page. The files stay in your storage until you delete them.
  </p>

  <h2>Camera and pictures</h2>
  <p>
    The camera is used to scan barcodes and to take photos for your recipes, and only when you ask for it.
    Barcodes are read on your device, and the camera picture is not saved or sent anywhere. When you add a
    photo to a recipe, details such as where it was taken are left out.
  </p>

  <h2>The website</h2>
  <p>
    The website is delivered by Cloudflare, which handles technical details such as your IP address to
    do so. The button for Buy Me a Coffee is loaded from their servers. The apps do neither.
  </p>

  <h2>Questions</h2>
  <p>
    Ask on <a href="https://github.com/joeseos/paintmatcher/issues" target="_blank" rel="noopener noreferrer">GitHub</a>.
    Questions there can be read by everyone.
  </p>
</main>

<style>
  main {
    max-width: 680px;
    margin: 0 auto;
    padding: 24px 16px 40px;
    font-size: 14px;
  }
  h1 {
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }
  h2 {
    margin: 24px 0 4px;
    font-size: 15px;
    font-weight: 600;
  }
  p {
    color: var(--fg-muted);
  }
  .updated {
    margin-bottom: 16px;
    font-size: 12px;
  }
  a {
    color: var(--fg);
  }
</style>
