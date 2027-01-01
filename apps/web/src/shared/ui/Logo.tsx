export function Logo({ small = false }: { small?: boolean }) {
  return (
    <span className={'brand' + (small ? ' compact' : '')}>
      <svg
        width="44"
        height="44"
        viewBox="0 0 48 48"
        aria-hidden
        fill="none"
        stroke="currentColor"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 22h28v3a14 14 0 0 1-28 0zM34 23c12-2 10 12-2 11M10 43h25" />
        <path
          fill="currentColor"
          stroke="none"
          d="M20 18C12 19 9 13 10 7c7 0 11 4 10 11ZM22 18C22 8 28 5 36 4c0 9-5 14-14 14Z"
        />
      </svg>
      {!small && <span>Mộc Café</span>}
    </span>
  );
}
