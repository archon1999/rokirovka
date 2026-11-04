import { Box, Button, Link, List, ListItem, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";
import { Brand } from "../../shared/Brand";
import { Icon } from "../../shared/Icon";

const groups = [
  {
    title: "Ta’lim",
    links: [
      ["/learn", "Darslar va yo‘l xaritasi"],
      ["/studies", "Interaktiv darslar"],
      ["/guides", "Qo‘llanmalar"],
      ["/library", "Kutubxona"],
      ["/glossary", "Shaxmat atamalari"],
    ],
  },
  {
    title: "Mashq va o‘yin",
    links: [
      ["/puzzles", "Masalalar va Storm"],
      ["/play", "Shaxmat o‘ynash"],
      ["/analysis", "Tahlil doskasi"],
      ["/games", "O‘quv o‘yinlari"],
      ["/play/tournaments", "Do‘stona turnirlar"],
    ],
  },
  {
    title: "Shaxmat olami",
    links: [
      ["/master-games", "Mashhur partiyalar"],
      ["/uzbekistan", "O‘zbekiston shaxmati"],
      ["/ratings", "Jahon reytingi"],
      ["/tournaments", "Turnirlar"],
      ["/dashboard", "Mashg‘ulotlarim"],
      ["/library?tab=saved", "Saqlanganlar"],
    ],
  },
];

export function SiteFooter() {
  return (
    <Box component="footer" className="site-footer">
      <Box className="footer-top">
        <Box className="footer-brand">
          <Brand />
          <Typography component="p">
            O‘zbek tilida shaxmat. Darslar, mashqlar va doskada o‘rganiladigan
            haqiqiy partiyalar.
          </Typography>
        </Box>
        {groups.map((group, index) => (
          <Box
            component="nav"
            className="footer-group"
            key={group.title}
            aria-labelledby={`footer-group-${index}`}
          >
            <Typography component="h2" id={`footer-group-${index}`}>
              {group.title}
            </Typography>
            <List disablePadding className="footer-links">
              {group.links.map(([to, title]) => (
                <ListItem disablePadding key={to}>
                  <Link
                    component={RouterLink}
                    to={to}
                    underline="none"
                    color="inherit"
                  >
                    {title}
                  </Link>
                </ListItem>
              ))}
            </List>
          </Box>
        ))}
      </Box>
      <Box className="footer-bottom">
        <Typography component="small">
          © {new Date().getFullYear()} Rokirovka
        </Typography>
        <Box className="footer-sources">
          <Link
            href="https://ratings.fide.com/"
            target="_blank"
            rel="noreferrer"
            underline="hover"
            color="inherit"
          >
            FIDE reytinglari <Icon name="ExternalLink" size={11} />
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href="https://database.lichess.org/#puzzles"
            target="_blank"
            rel="noreferrer"
            underline="hover"
            color="inherit"
          >
            Lichess masalalari <Icon name="ExternalLink" size={11} />
          </Link>
        </Box>
        <Button
          component="a"
          href="#main"
          size="small"
          color="inherit"
          className="footer-top-link"
        >
          Yuqoriga <Icon name="ArrowUp" size={15} />
        </Button>
      </Box>
    </Box>
  );
}
