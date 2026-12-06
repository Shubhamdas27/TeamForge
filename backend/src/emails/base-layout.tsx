import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import type { ReactNode } from 'react';

export interface BaseEmailLayoutProps {
  previewText: string;
  heading: string;
  actionLabel?: string;
  actionUrl?: string;
  children: ReactNode;
}

export function BaseEmailLayout({
  previewText,
  heading,
  actionLabel,
  actionUrl,
  children,
}: BaseEmailLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={brandHeaderStyle}>
            <Text style={brandMarkStyle}>TeamForge</Text>
          </Section>

          <Section style={contentStyle}>
            <Heading style={headingStyle}>{heading}</Heading>
            {children}

            {actionLabel && actionUrl ? (
              <Section style={ctaWrapStyle}>
                <Button href={actionUrl} style={ctaButtonStyle}>
                  {actionLabel}
                </Button>
              </Section>
            ) : null}

            <Hr style={hrStyle} />
            <Text style={footerStyle}>
              Sent automatically by TeamForge. Manage your notification channels anytime under
              Settings → Notifications.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const bodyStyle = {
  backgroundColor: '#f4f5f7',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  margin: '0',
  padding: '24px 0',
};

const containerStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  margin: '0 auto',
  maxWidth: '580px',
  overflow: 'hidden',
};

const brandHeaderStyle = {
  backgroundColor: '#4f46e5',
  padding: '16px 24px',
};

const brandMarkStyle = {
  color: '#ffffff',
  fontSize: '16px',
  fontWeight: '700',
  letterSpacing: '0.3px',
  margin: '0',
};

const contentStyle = {
  padding: '24px',
};

const headingStyle = {
  color: '#111827',
  fontSize: '20px',
  fontWeight: '700',
  lineHeight: '28px',
  margin: '0 0 12px',
};

const ctaWrapStyle = {
  marginTop: '20px',
};

const ctaButtonStyle = {
  backgroundColor: '#4f46e5',
  borderRadius: '6px',
  color: '#ffffff',
  display: 'inline-block',
  fontSize: '14px',
  fontWeight: '600',
  padding: '10px 18px',
  textDecoration: 'none',
};

const hrStyle = {
  borderColor: '#e5e7eb',
  margin: '24px 0 16px',
};

const footerStyle = {
  color: '#6b7280',
  fontSize: '12px',
  lineHeight: '18px',
  margin: '0',
};
