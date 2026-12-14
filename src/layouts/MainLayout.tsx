import { Box } from "@mui/material";
import { Outlet } from "react-router";
import Navbar from "../components/NavBar";

export default function MainLayout() {
  return (
    <>
      <Navbar />
      <Box component="div" sx={{ flex: 1 }}>
        <Outlet />
      </Box>
    </>
  );
}