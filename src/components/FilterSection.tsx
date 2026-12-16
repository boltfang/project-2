import { useEffect, useState } from "react";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import SearchIcon from "@mui/icons-material/Search";
import {
  Box,
  Checkbox,
  Divider,
  FormControlLabel,
  FormGroup,
  InputAdornment,
  Paper,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { getAllCategories } from "../services/OpenBookRank";
import type { Category } from "../services/OpenBookRank";

export interface Filters {
  categories: string[]; // empty array = "All Books"
  search?: string;
  yearFrom?: number;
  yearTo?: number;
  pagesFrom?: number;
  pagesTo?: number;
  minRating?: number;
  hasAwards?: boolean;
}

interface FilterSidebarProps {
  onChange?: (filters: Filters) => void;
}

const DEFAULT_FILTERS: Filters = { categories: [] };
const VISIBLE_CATEGORY_COUNT = 15;

export default function FilterSidebar({ onChange }: FilterSidebarProps) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showAdditionalCategories, setShowAdditionalCategories] = useState(false);

  // Load filter categories once when the sidebar mounts.
  useEffect(() => {
    getAllCategories()
      .then((data) => setCategories(data))
      .catch((err) => console.error("OpenBookRank fetch error:", err));
  }, []);

  /** Applies a partial filter change and sends the complete filter state upward. */
  const update = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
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
      sx={{
        width: "20%",
        maxWidth: "20vw",
        minWidth: 0,
        flexShrink: 0,
        "& h3": { color: "var(--accent)" },
      }}
    >
      <Box sx={{ p: 2 }}>
        <TextField
          label="Search books"
          size="small"
          fullWidth
          value={filters.search ?? ""}
          onChange={(event) => update({ search: event.target.value })}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon aria-hidden="true" />
                </InputAdornment>
              ),
            },
          }}
          sx={{ mb: 2}}
        />

        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
          Category
        </Typography>
        <FormGroup
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            columnGap: 1,
            "& .MuiFormControlLabel-label": { flex: 1, minWidth: 0 },
          }}
        >
          <FormControlLabel
            label={
              <Typography
                variant="body2"
                sx={{
                  minWidth: 0,
                  display: "block",
                  width: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                All Books
              </Typography>
            }
            sx={{ m: 0, minWidth: 0, width: "100%" }}
            control={
              <Checkbox
                size="small"
                checked={allBooksChecked}
                onChange={handleAllBooks}
                sx={{ flexShrink: 0 }}
              />
            }
          />
          {categories.slice(0, VISIBLE_CATEGORY_COUNT).map((cat) => (
            <FormControlLabel
              key={cat.category}
              label={
                <Tooltip title={cat.name} enterDelay={0} enterNextDelay={0}>
                  <Typography
                    variant="body2"
                    sx={{
                      minWidth: 0,
                      display: "block",
                      width: "100%",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {cat.name}
                  </Typography>
                </Tooltip>
              }
              sx={{ m: 0, minWidth: 0, width: "100%" }}
              control={
                <Checkbox
                  size="small"
                  checked={filters.categories.includes(cat.category)}
                  onChange={() => handleCategory(cat.category)}
                  sx={{ flexShrink: 0 }}
                />
              }
            />
          ))}
        </FormGroup>
        {categories.length > VISIBLE_CATEGORY_COUNT && (
          <Box>
            <FormGroup
              id="additional-book-categories"
              sx={{
                display: showAdditionalCategories ? "grid" : "none",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                columnGap: 1,
                "& .MuiFormControlLabel-label": { flex: 1, minWidth: 0 },
              }}
            >
              {categories.slice(VISIBLE_CATEGORY_COUNT).map((cat) => (
                <FormControlLabel
                  key={cat.category}
                  label={
                    <Tooltip title={cat.name} enterDelay={0} enterNextDelay={0}>
                      <Typography
                        variant="body2"
                        sx={{
                          minWidth: 0,
                          display: "block",
                          width: "100%",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {cat.name}
                      </Typography>
                    </Tooltip>
                  }
                  sx={{ m: 0, minWidth: 0, width: "100%" }}
                  control={
                    <Checkbox
                      size="small"
                      checked={filters.categories.includes(cat.category)}
                      onChange={() => handleCategory(cat.category)}
                      sx={{ flexShrink: 0 }}
                    />
                  }
                />
              ))}
            </FormGroup>
            <Box
              component="button"
              type="button"
              aria-label="Toggle additional categories"
              aria-expanded={showAdditionalCategories}
              aria-controls="additional-book-categories"
              onClick={() =>
                setShowAdditionalCategories((isShowing) => !isShowing)
              }
              sx={{
                display: "flex",
                justifyContent: "center",
                width: "100%",
                mt: 1,
                p: 0,
                border: 0,
                background: "none",
                color: "inherit",
                font: "inherit",
                cursor: "pointer",
              }}
            >
              <KeyboardArrowDown
                aria-hidden="true"
                sx={{
                  transform: showAdditionalCategories
                    ? "rotate(180deg)"
                    : "none",
                  transition: "transform 150ms ease",
                }}
              />
            </Box>
          </Box>
        )}

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
          Publication year
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 1,
            mt: 1,
          }}
        >
          <TextField
            label="From"
            type="number"
            size="small"
            value={filters.yearFrom ?? ""}
            onChange={(event) =>
              update({
                yearFrom:
                  event.target.value === ""
                    ? undefined
                    : Number(event.target.value),
              })
            }
          />
          <TextField
            label="To"
            type="number"
            size="small"
            value={filters.yearTo ?? ""}
            onChange={(event) =>
              update({
                yearTo:
                  event.target.value === ""
                    ? undefined
                    : Number(event.target.value),
              })
            }
          />
        </Box>

        <Typography
          variant="subtitle1"
          component="h3"
          sx={{ fontWeight: 700, mt: 2 }}
        >
          Page count
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 1,
            mt: 1,
          }}
        >
          <TextField
            label="From"
            type="number"
            size="small"
            value={filters.pagesFrom ?? ""}
            onChange={(event) =>
              update({
                pagesFrom:
                  event.target.value === ""
                    ? undefined
                    : Number(event.target.value),
              })
            }
          />
          <TextField
            label="To"
            type="number"
            size="small"
            value={filters.pagesTo ?? ""}
            onChange={(event) =>
              update({
                pagesTo:
                  event.target.value === ""
                    ? undefined
                    : Number(event.target.value),
              })
            }
          />
        </Box>

        <Typography
          variant="subtitle1"
          component="h3"
          sx={{ fontWeight: 700, mt: 2 }}
        >
          Rating (score)
        </Typography>
        <TextField
          label="Minimum (0–10)"
          type="number"
          size="small"
          fullWidth
          value={filters.minRating ?? ""}
          slotProps={{ htmlInput: { min: 0, max: 10, step: 0.1 } }}
          onChange={(event) =>
            update({
              minRating:
                event.target.value === ""
                  ? undefined
                  : Number(event.target.value),
            })
          }
          sx={{ mt: 1 }}
        />

        <FormControlLabel
          label="Has awards"
          sx={{ mt: 1, ml: 0 }}
          control={
            <Checkbox
              size="small"
              checked={filters.hasAwards ?? false}
              onChange={(event) =>
                update({ hasAwards: event.target.checked ? true : undefined })
              }
            />
          }
        />
      </Box>
    </Paper>
  );
}
