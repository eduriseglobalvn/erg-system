import type { ReactNode } from "react";
import MailIcon from "@mui/icons-material/Mail";
import PhoneIcon from "@mui/icons-material/Phone";
import PlaceIcon from "@mui/icons-material/Place";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import type { SxProps, Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

type ErgFooterProps = {
  sx?: SxProps<Theme>;
};

const BLUE = "var(--erg-blue)";
const ACCENT = "#cc0022";

export function ErgFooter({ sx }: ErgFooterProps) {
  return (
    <Box
      component="footer"
      sx={[{ bgcolor: "background.default", color: BLUE, fontFamily: "inherit", position: "relative", pt: 3.5 }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      <Box sx={{ bgcolor: BLUE, height: 4, left: 0, position: "absolute", top: 0, width: "100%" }} />

      <Container maxWidth={false} sx={{ pb: { xs: 5.5, md: 7 }, px: { xs: 2, md: 3 } }}>
        <Box sx={{ alignItems: { lg: "start" }, display: "grid", gap: 3, gridTemplateColumns: { lg: "0.9fr 1.1fr 1.1fr" } }}>
          <Box>
            <Box sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
              <Box
                alt="Edurise Global Logo"
                component="img"
                height={36}
                src="https://media.erg.edu.vn/logo/erg.png"
                sx={{ height: "auto", objectFit: "contain", width: 82 }}
                width={82}
              />
              <Typography component="span" sx={{ color: BLUE }} variant="subtitle1">Edurise Global</Typography>
            </Box>
            <Typography component="p" sx={{ color: "text.secondary", fontWeight: "fontWeightMedium", maxWidth: 384, mb: 0, mt: 1.5 }} variant="body2">
              Giáo dục công nghệ cho học sinh và giáo viên ERG.
            </Typography>
          </Box>

          <ContactColumn
            title="Trụ sở chính"
            address="83B Hoàng Sa, Phường Tân Định, TP. Hồ Chí Minh"
            mapHref="https://maps.app.goo.gl/nkpn1e1KZJ1ZvrYg8"
            phone="0766.144.888"
            phoneHref="tel:0766144888"
            email="info@erg.edu.vn"
            emailHref="mailto:info@erg.edu.vn"
          />

          <ContactColumn
            title="Chi nhánh"
            address="40-42 Bình Phú, Phường Bình Phú, TP. Hồ Chí Minh"
            mapHref="https://maps.app.goo.gl/A5izGLp4PALPgjX26"
            phone="0967.689.259"
            phoneHref="tel:0967689259"
            email="daotao@erg.edu.vn"
            emailHref="mailto:daotao@erg.edu.vn"
          />
        </Box>
      </Container>

      <Box sx={{ position: "relative", width: "100%" }}>
        <Box sx={{ left: 0, lineHeight: 0, overflow: "hidden", position: "absolute", top: 0, transform: "translateY(-99%)", width: "100%", zIndex: 10 }}>
          <Box
            component="svg"
            preserveAspectRatio="none"
            viewBox="0 0 1200 120"
            xmlns="http://www.w3.org/2000/svg"
            sx={{ display: "block", height: { xs: 24, md: 38 }, position: "relative", width: "calc(100% + 1.3px)" }}
          >
            <path
              fill={BLUE}
              d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z"
            />
          </Box>
        </Box>

        <Box sx={{ bgcolor: BLUE, position: "relative", py: 1.5, zIndex: 20 }}>
          <Container
            maxWidth={false}
            sx={{
              alignItems: "center",
              color: "rgba(255,255,255,0.72)",
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              gap: 1.5,
              justifyContent: "space-between",
              px: { xs: 2, md: 3 },
              typography: "caption",
            }}
          >
            <Box component="p" sx={{ m: 0, textAlign: { xs: "center", md: "left" } }}>© 2026 Edurise Global. All rights reserved.</Box>

            <Box sx={{ alignItems: "center", display: "flex", gap: 2.5 }}>
              <FooterPolicyLink href="#">Điều khoản sử dụng</FooterPolicyLink>
              <Box component="span" sx={{ color: "rgba(255,255,255,0.35)" }}>|</Box>
              <FooterPolicyLink href="#">Chính sách bảo mật</FooterPolicyLink>
            </Box>
          </Container>
        </Box>
      </Box>
    </Box>
  );
}

function ContactColumn({
  address,
  email,
  emailHref,
  mapHref,
  phone,
  phoneHref,
  title,
}: {
  address: string;
  email: string;
  emailHref: string;
  mapHref: string;
  phone: string;
  phoneHref: string;
  title: string;
}) {
  return (
    <Box>
      <Typography component="h3" sx={{ color: BLUE, display: "inline-block", mb: 2, mt: 0, position: "relative" }} variant="subtitle2">
        {title}
        <Box component="span" sx={{ bgcolor: ACCENT, borderRadius: 9999, bottom: -8, height: 2, left: 0, position: "absolute", width: 36 }} />
      </Typography>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25, typography: "body2" }}>
        <ContactLink href={mapHref} icon={<PlaceIcon fontSize="inherit" />} target="_blank">
          {address}
        </ContactLink>
        <ContactLink href={phoneHref} icon={<PhoneIcon fontSize="inherit" />}>
          {phone}
        </ContactLink>
        <ContactLink href={emailHref} icon={<MailIcon fontSize="inherit" />}>
          {email}
        </ContactLink>
      </Box>
    </Box>
  );
}

function ContactLink({
  children,
  href,
  icon,
  target,
}: {
  children: ReactNode;
  href: string;
  icon: ReactNode;
  target?: "_blank";
}) {
  return (
    <Box
      component="a"
      href={href}
      rel={target ? "noopener noreferrer" : undefined}
      target={target}
      sx={{
        alignItems: "flex-start",
        color: BLUE,
        display: "flex",
        fontWeight: "fontWeightMedium",
        gap: 1.5,
        textDecoration: "none",
        transition: "color 0.15s",
        "&:hover": { color: ACCENT },
        "&:hover .contact-icon": { bgcolor: ACCENT, color: "common.white" },
      }}
    >
      <Box
        className="contact-icon"
        component="span"
        sx={{
          bgcolor: "background.paper",
          borderRadius: "50%",
          boxShadow: 1,
          color: ACCENT,
          display: "inline-flex",
          flexShrink: 0,
          "& svg": { height: 17, width: 17 },
          mt: 0.25,
          p: 0.75,
          transition: "all 0.15s",
        }}
      >
        {icon}
      </Box>
      <span>{children}</span>
    </Box>
  );
}

function FooterPolicyLink({ children, href }: { children: ReactNode; href: string }) {
  return (
    <Box
      component="a"
      href={href}
      sx={{
        color: "inherit",
        position: "relative",
        textDecoration: "none",
        transition: "color 0.15s",
        "&:hover": { color: "common.white" },
        "&:hover .policy-underline": { width: "100%" },
      }}
    >
      {children}
      <Box
        className="policy-underline"
        component="span"
        sx={{ bgcolor: ACCENT, bottom: -4, height: 2, left: 0, position: "absolute", transition: "width 0.15s", width: 0 }}
      />
    </Box>
  );
}
