import { useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Divider,
  FormControl,
  FormControlLabel,
  FormGroup,
  MenuItem,
  Paper,
  Select,
  Typography,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";

// Placeholder data - swap these for real values once the API is wired up.
const CATEGORIES = [
  "Fantasy",
  "Science Fiction",
  "Mystery",
  "Horror",
  "Romance",
  "Classics",
] as const;

const RATING_OPTIONS = [
  { label: "Any Rating", value: "" },
  { label: "9.0 and up", value: "9" },
  { label: "8.0 and up", value: "8" },
  { label: "7.0 and up", value: "7" },
  { label: "6.0 and up", value: "6" },
];

export interface Filters {
  categories: string[]; // empty array = "All Books"
  minRating: string; // "" = any rating
}

interface FilterSidebarProps {
  // Optional: lets the parent page react to filter changes later.
  onChange?: (filters: Filters) => void;
}

const DEFAULT_FILTERS: Filters = { categories: [], minRating: "" };

export default function FilterSidebar({ onChange }: FilterSidebarProps) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  const update = (next: Filters) => {
    setFilters(next);
    onChange?.(next);
  };

  const allBooksChecked = filters.categories.length === 0;

  const handleAllBooks = () => {
    // Checking "All Books" clears any specific categories.
    update({ ...filters, categories: [] });
  };

  const handleCategory = (category: string) => {
    const selected = filters.categories.includes(category)
      ? filters.categories.filter((c) => c !== category)
      : [...filters.categories, category];
    update({ ...filters, categories: selected });
  };

  const handleRating = (event: SelectChangeEvent) => {
    update({ ...filters, minRating: event.target.value });
  };

  const handleClear = () => update(DEFAULT_FILTERS);

  return (
    <Paper
      variant="outlined"
      component="aside"
      aria-label="Filters"
      sx={{ width: 260, flexShrink: 0 }}
    >
      <Typography variant="h6" component="h2" sx={{ p: 2, fontWeight: 700 }}>
        Filters
      </Typography>
      <Divider />

      <Box sx={{ p: 2 }}>
        {/* Category */}
        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
          Category
        </Typography>
        <FormGroup>
          <FormControlLabel
            label="All Books"
            control={
              <Checkbox
                size="small"
                checked={allBooksChecked}
                onChange={handleAllBooks}
              />
            }
          />
          {CATEGORIES.map((category) => (
            <FormControlLabel
              key={category}
              label={category}
              control={
                <Checkbox
                  size="small"
                  checked={filters.categories.includes(category)}
                  onChange={() => handleCategory(category)}
                />
              }
            />
          ))}
        </FormGroup>

        <Divider sx={{ my: 2 }} />

        {/* Minimum rating */}
        <Typography
          variant="subtitle1"
          component="h3"
          id="min-rating-label"
          sx={{ fontWeight: 700, mb: 1 }}
        >
          Minimum Rating
        </Typography>
        <FormControl fullWidth size="small">
          <Select
            displayEmpty
            labelId="min-rating-label"
            value={filters.minRating}
            onChange={handleRating}
          >
            {RATING_OPTIONS.map((option) => (
              <MenuItem key={option.label} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Button
          fullWidth
          variant="outlined"
          color="inherit"
          onClick={handleClear}
          sx={{ mt: 3 }}
        >
          Clear Filters
        </Button>
      </Box>
    </Paper>
  );
}