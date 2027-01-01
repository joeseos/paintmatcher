<script>
  /**
   * A hooded wizard on a painting handle, lit from the left. `primed` shows it before any paint.
   * @type {{ primed?: boolean, height?: number }}
   */
  let { primed = false, height = 170 } = $props();
</script>

<svg class:primed {height} viewBox="0 0 124 190" aria-hidden="true">
  <!-- The cork and the base it stands on. -->
  <path fill="#c99a60" d="M36 152h52l-5 38H41Z" />
  <path fill="#9c7040" d="M68 152h20l-5 38H66Z" />
  <path fill="#15191a" d="M24 146h76v7c0 7-17 11-38 11s-38-4-38-11Z" />
  <ellipse class="ground" cx="62" cy="146" rx="38" ry="10" />

  <path class="staff" d="M97 30v114" />
  <path class="cloak" d="M60 34C42 42 38 66 34 92c-4 24-9 40-8 54 20 8 48 8 66 0 2-16-4-34-7-54-3-28-7-50-25-58Z" />
  <path class="shade" d="M62 36c17 9 21 30 23 56 3 20 9 38 7 54-8 4-18 5-27 6 7-36 6-78-3-116Z" />
  <path class="fold" d="M52 74c-2 26-6 50-8 75M74 84c2 22 4 42 3 65" />
  <path class="light" d="M43 66c-5 22-9 46-13 66M57 84c-1 20-3 38-4 56" />
  <path class="trim" d="M26 140c20 8 47 8 67 0l-1 7c-18 8-46 8-66 0Z" />
  <!-- The arm that holds the staff. -->
  <path class="cloak" d="M70 62c12 4 22 12 30 20l-5 14c-12-2-22-8-29-16Z" />
  <path class="shade" d="M67 79c8 8 17 15 28 17l3-8c-12-1-22-5-31-9Z" />
  <circle class="skin" cx="97" cy="88" r="6" />

  <path class="cloak" d="M60 12C41 17 38 40 43 56c9 9 27 9 35 0 5-16 1-39-18-44Z" />
  <path class="shade" d="M60 12c19 5 23 28 18 44-3 4-8 6-13 7 8-16 6-36-5-51Z" />
  <path class="light" d="M53 20c-7 6-10 17-9 28" />
  <path class="trim" d="M61 26c-13 4-15 22-9 32 5 5 14 5 19 0 6-10 3-28-10-32Z" />
  <path fill="#0c0e10" d="M61 31c-9 4-11 17-6 25 4 4 9 4 13 0 5-8 2-21-7-25Z" />
  <path class="eyes" d="M57 45h2.5M64.5 45H67" />
  <path class="gem" d="m97 8 8 11-8 14-8-14Z" />
  <path class="gem-light" d="m97 8-8 11 8 3Z" />
</svg>

<style>
  svg {
    --cloak: #a3120e;
    --shade: #650705;
    --light: #e2452c;
    --trim: #e0b04f;
    --staff: #7a5230;
    --skin: #c47652;
    --ground: #6d6a52;
    --gem: #2f8fc4;
    --gem-light: #a6e0f5;
    display: block;
    flex-shrink: 0;
  }
  .primed {
    --cloak: #7f878a;
    --shade: #50575a;
    --light: #b9c0c2;
    --trim: #959c9f;
    --staff: #6a7174;
    --skin: #8d9497;
    --ground: #6a7174;
    --gem: #858c8f;
    --gem-light: #c2c8ca;
  }
  .cloak { fill: var(--cloak); }
  .shade { fill: var(--shade); }
  .trim { fill: var(--trim); }
  .skin { fill: var(--skin); }
  .ground { fill: var(--ground); }
  .gem { fill: var(--gem); }
  .gem-light,
  .primed .eyes { fill: var(--gem-light); }
  .fold,
  .light,
  .staff,
  .eyes {
    fill: none;
    stroke-linecap: round;
  }
  .fold { stroke: var(--shade); stroke-width: 3; }
  .light { stroke: var(--light); stroke-width: 2.5; }
  .staff { stroke: var(--staff); stroke-width: 5; }
  .eyes { stroke: var(--gem-light); stroke-width: 2.5; }
  .primed .eyes { stroke: none; }
</style>
