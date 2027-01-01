// What the shell needs of the Christmas auth wall: its page colours, and the greeting's room while the rest is fetched.
export const noelAuthSx = {
  sky: { day: "#E8A1AA", evening: "#0F4C5C" },
  hello: { day: "#3A2440", evening: "#FFF6DD" },
  helloRoom: { fontSize: { xs: 28, md: "clamp(30px, 3.4vw, 48px)" }, height: "1.1em" },
} as const;
