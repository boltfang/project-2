import { Box, Button, Typography } from "@mui/material";
import { Link } from "react-router";

export default function NotFound() {
  return (
    <Box component="main" sx={{ p: 3, textAlign: "center" }}>
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
        Page not found
      </Typography>
      <Typography sx={{ mb: 3 }}>
        We couldn't find the page you were looking for.
      </Typography>
      <Button component={Link} to="/" variant="contained">
        Back to Explore
      </Button>
    </Box>
  );
}
