import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import Dialog from "@mui/material/Dialog";
import Drawer from "@mui/material/Drawer";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";

import { blocked } from "./blocked";

afterEach(cleanup);

it.each([
  ["menu", <Menu anchorEl={document.body} open><MenuItem>Một</MenuItem></Menu>],
  ["select", <Select open value="a"><MenuItem value="a">Một</MenuItem></Select>],
  ["dialog", <Dialog open>x</Dialog>],
  ["drawer", <Drawer open>x</Drawer>],
])("waits for an open %s", (_, element) => {
  render(element);
  expect(blocked()).toBe(true);
});

it.each([
  ["drawer", <Drawer keepMounted open={false}>x</Drawer>],
  ["menu", <Menu keepMounted open={false}><MenuItem>Một</MenuItem></Menu>],
  ["permanent drawer", <Drawer variant="permanent">x</Drawer>],
])("does not count a closed %s left mounted", (_, element) => {
  render(element);
  expect(blocked()).toBe(false);
});
