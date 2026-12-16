import IconButton from '@mui/material/IconButton';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import { useNavigate } from 'react-router';
import { useAuth } from '../../../../auth/useAuth';
import { useFavorites } from '../../../../favorites/useFavorites';
import './FavoriteButton.css';

type FavoriteButtonProps = {
  slug: string;
};

/** Toggles a book favorite, redirecting unauthenticated users to login. */
export default function FavoriteButton({ slug }: FavoriteButtonProps) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();

  const favorite = isAuthenticated && isFavorite(slug);

  function handleClick() {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    toggleFavorite(slug);
  }

  let buttonClass = 'favoriteButton';
  let tooltip = 'Add to favorites';

  if (!isAuthenticated) {
    buttonClass += ' loggedOut';
    tooltip = 'Log in to favorite';
  } else if (favorite) {
    buttonClass += ' favorite';
    tooltip = 'Remove from favorites';
  }

  return (
    <IconButton
      type="button"
      className={buttonClass}
      onClick={handleClick}
      title={tooltip}
      aria-label={tooltip}
      aria-pressed={isAuthenticated ? favorite : undefined}
    >
      {favorite ? <StarIcon fontSize="inherit" /> : <StarBorderIcon fontSize="inherit" />}
    </IconButton>
  );
}
