import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { useAuth } from "../auth/useAuth";

/** Submits credentials through auth context and redirects signed-in users. */
export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, isAuthenticated, isLoading, errorMessage } = useAuth();
  const navigate = useNavigate();

  // Keep authenticated users from remaining on the login form.
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/explore", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await login({ email, password });
  };

  return (
    <Box
      component="main"
      sx={{ display: "flex", justifyContent: "center", p: 3 }}
    >
      <Paper
        component="form"
        variant="outlined"
        onSubmit={handleSubmit}
        sx={{ display: "grid", gap: 2, width: "100%", maxWidth: 420, p: 3 }}
      >
        <Typography variant="h4" component="h1">
          Log in
        </Typography>
        <Typography variant="body2">
          Sign in to your BookRank account.
        </Typography>
        {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          fullWidth
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          fullWidth
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" variant="contained" disabled={isLoading}>
          {isLoading ? <CircularProgress size={22} color="inherit" /> : "Log in"}
        </Button>
        <Typography variant="caption" color="text.secondary">
          Demo account: user1@example.com / Password1
        </Typography>
      </Paper>
    </Box>
  );
}
