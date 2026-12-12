import { useEffect, useState } from "react";
import {
  Box,
  Checkbox,
  Divider,
  FormControlLabel,
  FormGroup,
  Paper,
  Typography,
} from "@mui/material";
import { getAllCategories } from "../services/OpenBookRank";
import type { Category } from "../services/OpenBookRank";

export interface Filters {
  categories: string[]; // empty array = "All Books"
}

interface FilterSidebarProps {
  onChange?: (filters: Filters) => void;
}

const DEFAULT_FILTERS: Filters = { categories: [] };

export default function FilterSidebar({ onChange }: FilterSidebarProps) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    getAllCategories()
      .then((data) => setCategories(data))
      .catch((err) => console.error("OpenBookRank fetch error:", err));
  }, []);

  const update = (next: Filters) => {
    setFilters(next);
    onChange?.(next);
  };

  const allBooksChecked = filters.categories.length === 0;

  const handleAllBooks = () => {
    update({ categories: [] });
  };

  const handleCategory = (categorySlug: string) => {
    const selected = filters.categories.includes(categorySlug)
      ? filters.categories.filter((c) => c !== categorySlug)
      : [...filters.categories, categorySlug];
    update({ categories: selected });
  };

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
          {categories.map((cat) => (
            <FormControlLabel
              key={cat.category}
              label={cat.name}
              control={
                <Checkbox
                  size="small"
                  checked={filters.categories.includes(cat.category)}
                  onChange={() => handleCategory(cat.category)}
                />
              }
            />
          ))}
        </FormGroup>
      </Box>
    </Paper>
  );
}
