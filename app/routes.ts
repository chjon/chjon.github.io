import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("resume", "routes/resume.tsx"),
  route("chemicalculator", "routes/chemicalculator.tsx"),
  route("sudoku", "routes/sudoku.tsx"),
] satisfies RouteConfig;
