<?php
declare(strict_types=1);

require_once __DIR__ . '/config_loader.php';
require_once __DIR__ . '/phpmailer/Exception.php';
require_once __DIR__ . '/phpmailer/PHPMailer.php';
require_once __DIR__ . '/phpmailer/SMTP.php';

use PHPMailer\PHPMailer\Exception as MailerException;
use PHPMailer\PHPMailer\PHPMailer;

/**
 * Sends branded HTML emails via dynamic SMTP credentials from private config.php
 * using bundled PHPMailer v7.5.0.
 */

function horizon_send_html_email(
    string $toEmail,
    string $toName,
    string $subject,
    string $htmlBody,
    ?string $textBody = null
): array {
    $cfg = horizon_config();
    $smtp = $cfg['smtp'] ?? [];
    if (empty($smtp['enabled'])) {
        return ['sent' => false, 'error' => 'SMTP email sending is disabled in config.php.'];
    }

    $host = trim((string)($smtp['host'] ?? ''));
    $port = (int)($smtp['port'] ?? 465);
    $encryption = strtolower(trim((string)($smtp['encryption'] ?? 'ssl')));
    $username = trim((string)($smtp['username'] ?? ''));
    $password = (string)($smtp['password'] ?? '');
    $fromEmail = trim((string)($smtp['from_email'] ?? $username));
    $fromName = trim((string)($smtp['from_name'] ?? ($cfg['app']['site_name'] ?? 'Horizon Estates')));
    $replyTo = trim((string)($smtp['reply_to'] ?? $fromEmail));

    if ($host === '' || $fromEmail === '') {
        return ['sent' => false, 'error' => 'SMTP host or sender address is missing in config.php.'];
    }

    // Optional offline capture log when host is explicitly 'log' during unit checks
    if ($host === 'log') {
        $logPath = rtrim(sys_get_temp_dir(), '/\\') . '/horizon_mail_log.jsonl';
        @file_put_contents($logPath, json_encode([
            'to' => $toEmail,
            'to_name' => $toName,
            'subject' => $subject,
            'html' => $htmlBody,
            'sent_at' => date(DATE_ATOM),
        ]) . "\n", FILE_APPEND | LOCK_EX);
        return ['sent' => true, 'error' => null];
    }

    $mail = new PHPMailer(true);
    try {
        $mail->isSMTP();
        $mail->Host = $host;
        $mail->Port = $port;
        $mail->CharSet = 'UTF-8';
        $mail->Timeout = 12;

        if ($encryption === 'none' || $encryption === 'off') {
            $mail->SMTPSecure = '';
            $mail->SMTPAutoTLS = false;
            $mail->SMTPAuth = ($username !== '' && $password !== '');
        } else {
            $mail->SMTPSecure = $encryption === 'tls'
                ? PHPMailer::ENCRYPTION_STARTTLS
                : PHPMailer::ENCRYPTION_SMTPS;
            $mail->SMTPAuth = true;
        }

        if ($mail->SMTPAuth) {
            $mail->Username = $username;
            $mail->Password = $password;
        }

        $mail->setFrom($fromEmail, $fromName);
        if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
            $mail->addReplyTo($replyTo, $fromName);
        }
        $mail->addAddress($toEmail, $toName !== '' ? $toName : $toEmail);

        $mail->isHTML(true);
        $mail->Subject = $subject;
        $mail->Body = $htmlBody;
        $mail->AltBody = $textBody ?? trim(strip_tags(str_replace(['<br>', '<br/>', '</p>', '</div>'], "\n", $htmlBody)));

        $mail->send();
        return ['sent' => true, 'error' => null];
    } catch (MailerException|Throwable $e) {
        return ['sent' => false, 'error' => $mail->ErrorInfo !== '' ? $mail->ErrorInfo : $e->getMessage()];
    }
}

function horizon_email_shell(string $siteName, string $eyebrow, string $heading, string $innerHtml, ?string $ctaUrl = null, ?string $ctaLabel = null): string
{
    $siteUrl = htmlspecialchars(horizon_site_url(), ENT_QUOTES, 'UTF-8');
    $safeSite = htmlspecialchars($siteName, ENT_QUOTES, 'UTF-8');
    $safeEyebrow = htmlspecialchars($eyebrow, ENT_QUOTES, 'UTF-8');
    $safeHeading = htmlspecialchars($heading, ENT_QUOTES, 'UTF-8');

    $ctaHtml = '';
    if ($ctaUrl && $ctaLabel) {
        $safeUrl = htmlspecialchars($ctaUrl, ENT_QUOTES, 'UTF-8');
        $safeLabel = htmlspecialchars($ctaLabel, ENT_QUOTES, 'UTF-8');
        $ctaHtml = <<<HTML
        <div style="margin:28px 0 10px;">
          <a href="{$safeUrl}" style="display:inline-block;background:#d8a853;color:#0b1329;font-weight:700;font-size:13px;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;padding:13px 26px;border-radius:8px;">
            {$safeLabel} &rarr;
          </a>
        </div>
        <p style="margin:10px 0 0;font-size:11px;color:#64748b;word-break:break-all;">
          Direct link: <a href="{$safeUrl}" style="color:#b47c28;">{$safeUrl}</a>
        </p>
        HTML;
    }

    return <<<HTML
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f5f4;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e7e5e4;box-shadow:0 8px 30px rgba(15,23,42,0.06);">
          <tr>
            <td style="background:#0b1329;padding:26px 32px;border-bottom:3px solid #d8a853;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:#d8a853;">{$safeSite}</div>
              <div style="font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#94a3b8;margin-top:8px;">{$safeEyebrow}</div>
              <h1 style="margin:6px 0 0;font-size:22px;line-height:1.3;color:#ffffff;font-weight:700;">{$safeHeading}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-size:14px;line-height:1.65;color:#334155;">
              {$innerHtml}
              {$ctaHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#fafaf9;padding:18px 32px;border-top:1px solid #e7e5e4;font-size:11px;color:#64748b;">
              Sent automatically by <strong>{$safeSite}</strong> &middot; <a href="{$siteUrl}" style="color:#64748b;text-decoration:underline;">{$siteUrl}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
}

function horizon_admin_notify_email(array $settings = []): string
{
    $cfg = horizon_config();
    $adminEmail = trim((string)($cfg['admin']['notify_email'] ?? ''));
    if ($adminEmail !== '' && filter_var($adminEmail, FILTER_VALIDATE_EMAIL)) {
        return $adminEmail;
    }
    $fallback = trim((string)($settings['public_email'] ?? ($cfg['smtp']['from_email'] ?? '')));
    return $fallback;
}

function horizon_send_admin_property_submitted_email(array $property, array $submitter, array $settings = []): array
{
    $adminEmail = horizon_admin_notify_email($settings);
    if ($adminEmail === '') {
        return ['sent' => false, 'recipient' => '', 'error' => 'Admin notify email not configured.'];
    }

    $siteName = (string)($settings['site_name'] ?? 'Horizon Estates');
    $reviewUrl = horizon_site_url() . '/admin?tab=approvals';
    $priceLabel = horizon_format_inr((int)$property['price'], (string)$property['listingType']);
    $title = htmlspecialchars((string)$property['title'], ENT_QUOTES, 'UTF-8');
    $location = htmlspecialchars((string)$property['location'], ENT_QUOTES, 'UTF-8');
    $category = htmlspecialchars((string)$property['category'], ENT_QUOTES, 'UTF-8');
    $ownerName = htmlspecialchars((string)($submitter['displayName'] ?? $property['ownerName']), ENT_QUOTES, 'UTF-8');
    $ownerEmail = htmlspecialchars((string)($submitter['email'] ?? $property['ownerEmail']), ENT_QUOTES, 'UTF-8');
    $ownerPhone = htmlspecialchars((string)($submitter['phone'] ?? $property['ownerPhone'] ?? 'Not provided'), ENT_QUOTES, 'UTF-8');
    $imgCount = count($property['images'] ?? []);
    $vidCount = count($property['videos'] ?? []);

    $body = <<<HTML
<p style="margin:0 0 14px;">A new property listing has been submitted for admin verification and approval. Until approved, it remains hidden from the public website and editing is locked for the user.</p>
<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 18px;margin-bottom:18px;">
  <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#b47c28;margin-bottom:8px;">Property Summary</div>
  <p style="margin:4px 0;"><strong>Title:</strong> {$title}</p>
  <p style="margin:4px 0;"><strong>Category:</strong> {$category} ({$property['listingType']})</p>
  <p style="margin:4px 0;"><strong>Price:</strong> {$priceLabel}</p>
  <p style="margin:4px 0;"><strong>Location:</strong> {$location}</p>
  <p style="margin:4px 0;"><strong>Media Assets:</strong> {$imgCount} photo(s), {$vidCount} video(s)</p>
</div>
<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:16px 18px;">
  <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#92400e;margin-bottom:8px;">Submitted By User</div>
  <p style="margin:4px 0;"><strong>Name:</strong> {$ownerName}</p>
  <p style="margin:4px 0;"><strong>Email:</strong> {$ownerEmail}</p>
  <p style="margin:4px 0;"><strong>Phone:</strong> {$ownerPhone}</p>
</div>
HTML;

    $html = horizon_email_shell(
        $siteName,
        'New Property Pending Approval',
        'Review Listing: ' . (string)$property['title'],
        $body,
        $reviewUrl,
        'Open Admin Approval Queue'
    );

    $res = horizon_send_html_email(
        $adminEmail,
        $siteName . ' Admin',
        "[{$siteName}] Approval Needed: {$property['title']}",
        $html
    );

    return array_merge($res, ['recipient' => $adminEmail]);
}

function horizon_send_owner_property_approved_email(array $property, array $settings = []): array
{
    $ownerEmail = trim((string)($property['ownerEmail'] ?? ''));
    if ($ownerEmail === '' || !filter_var($ownerEmail, FILTER_VALIDATE_EMAIL)) {
        return ['sent' => false, 'recipient' => $ownerEmail, 'error' => 'Property owner email is invalid or missing.'];
    }

    $siteName = (string)($settings['site_name'] ?? 'Horizon Estates');
    $propertyUrl = horizon_site_url() . '/' . ltrim((string)$property['slug'], '/');
    $priceLabel = horizon_format_inr((int)$property['price'], (string)$property['listingType']);
    $ownerName = htmlspecialchars((string)($property['ownerName'] ?? 'Property Owner'), ENT_QUOTES, 'UTF-8');
    $title = htmlspecialchars((string)$property['title'], ENT_QUOTES, 'UTF-8');
    $location = htmlspecialchars((string)$property['location'], ENT_QUOTES, 'UTF-8');
    $category = htmlspecialchars((string)$property['category'], ENT_QUOTES, 'UTF-8');

    $thumbHtml = '';
    $firstImg = (string)($property['images'][0] ?? '');
    if ($firstImg !== '') {
        $absImg = str_starts_with($firstImg, '/') ? horizon_site_url() . $firstImg : $firstImg;
        $safeImg = htmlspecialchars($absImg, ENT_QUOTES, 'UTF-8');
        $thumbHtml = "<img src=\"{$safeImg}\" alt=\"{$title}\" style=\"width:100%;max-height:220px;object-fit:cover;border-radius:10px;margin:0 0 16px;display:block;\" />";
    }

    $body = <<<HTML
<p style="margin:0 0 12px;">Dear <strong>{$ownerName}</strong>,</p>
<p style="margin:0 0 16px;font-size:15px;color:#0f172a;">
  <strong>Congratulations!</strong> Your property listing has been reviewed, approved by our admin team, and is now <strong>officially live</strong> on {$siteName}.
</p>
{$thumbHtml}
<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 18px;">
  <p style="margin:4px 0;"><strong>Property:</strong> {$title}</p>
  <p style="margin:4px 0;"><strong>Location:</strong> {$location}</p>
  <p style="margin:4px 0;"><strong>Listed Price:</strong> {$priceLabel} &middot; {$category}</p>
</div>
<p style="margin:16px 0 0;font-size:13px;color:#475569;">
  You can now view your live listing page anytime, share the clean link below with buyers, or update property details from your Member Portal dashboard.
</p>
HTML;

    $html = horizon_email_shell(
        $siteName,
        'Listing Approved & Published',
        "Congratulations! {$property['title']} is Live",
        $body,
        $propertyUrl,
        'View Your Live Property Page'
    );

    $res = horizon_send_html_email(
        $ownerEmail,
        (string)($property['ownerName'] ?? 'Property Owner'),
        "Congratulations! Your Property '{$property['title']}' is Live on {$siteName}",
        $html
    );

    return array_merge($res, ['recipient' => $ownerEmail]);
}

function horizon_send_owner_property_rejected_email(array $property, string $reason, array $settings = []): array
{
    $ownerEmail = trim((string)($property['ownerEmail'] ?? ''));
    if ($ownerEmail === '' || !filter_var($ownerEmail, FILTER_VALIDATE_EMAIL)) {
        return ['sent' => false, 'recipient' => $ownerEmail, 'error' => 'Property owner email is missing.'];
    }

    $siteName = (string)($settings['site_name'] ?? 'Horizon Estates');
    $ownerName = htmlspecialchars((string)($property['ownerName'] ?? 'Property Owner'), ENT_QUOTES, 'UTF-8');
    $title = htmlspecialchars((string)$property['title'], ENT_QUOTES, 'UTF-8');
    $safeReason = nl2br(htmlspecialchars($reason !== '' ? $reason : 'Please contact our advisory desk for verification details.', ENT_QUOTES, 'UTF-8'));

    $body = <<<HTML
<p style="margin:0 0 12px;">Dear <strong>{$ownerName}</strong>,</p>
<p style="margin:0 0 14px;">Thank you for submitting <strong>{$title}</strong> on {$siteName}. Our verification team could not publish this submission at this time.</p>
<div style="background:#fff1f2;border:1px solid #fecdd3;border-radius:10px;padding:14px 16px;color:#9f1239;">
  <strong>Reviewer Feedback:</strong><br/>{$safeReason}
</div>
HTML;

    $html = horizon_email_shell(
        $siteName,
        'Listing Review Update',
        "Update Regarding {$property['title']}",
        $body,
        horizon_site_url() . '/contact',
        'Contact Advisory Desk'
    );

    $res = horizon_send_html_email(
        $ownerEmail,
        (string)($property['ownerName'] ?? 'Property Owner'),
        "[{$siteName}] Listing Update: {$property['title']}",
        $html
    );

    return array_merge($res, ['recipient' => $ownerEmail]);
}

function horizon_send_admin_property_updated_email(array $property, array $actor, array $changedFields, array $settings = []): array
{
    $adminEmail = horizon_admin_notify_email($settings);
    if ($adminEmail === '') {
        return ['sent' => false, 'recipient' => '', 'error' => 'Admin notify email not configured.'];
    }

    $siteName = (string)($settings['site_name'] ?? 'Horizon Estates');
    $liveUrl = horizon_site_url() . '/' . ltrim((string)$property['slug'], '/');
    $auditUrl = horizon_site_url() . '/admin?tab=audit';
    $title = htmlspecialchars((string)$property['title'], ENT_QUOTES, 'UTF-8');
    $actorName = htmlspecialchars((string)($actor['displayName'] ?? 'Owner'), ENT_QUOTES, 'UTF-8');
    $actorEmail = htmlspecialchars((string)($actor['email'] ?? ''), ENT_QUOTES, 'UTF-8');
    $fieldsLabel = htmlspecialchars(!empty($changedFields) ? implode(', ', $changedFields) : 'Listing details', ENT_QUOTES, 'UTF-8');

    $body = <<<HTML
<p style="margin:0 0 14px;">An approved property owner just updated their live listing.</p>
<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 18px;">
  <p style="margin:4px 0;"><strong>Property:</strong> {$title}</p>
  <p style="margin:4px 0;"><strong>Updated Fields:</strong> {$fieldsLabel}</p>
  <p style="margin:4px 0;"><strong>Updated By:</strong> {$actorName} ({$actorEmail})</p>
  <p style="margin:4px 0;"><strong>Audit Console:</strong> <a href="{$auditUrl}" style="color:#b47c28;">{$auditUrl}</a></p>
</div>
HTML;

    $html = horizon_email_shell(
        $siteName,
        'Property Updated by Owner',
        "Owner Edited: {$property['title']}",
        $body,
        $liveUrl,
        'Inspect Live Property'
    );

    $res = horizon_send_html_email(
        $adminEmail,
        $siteName . ' Admin',
        "[{$siteName}] Listing Updated by Owner: {$property['title']}",
        $html
    );

    return array_merge($res, ['recipient' => $adminEmail]);
}

function horizon_send_password_reset_email(string $toEmail, string $toName, string $resetToken, array $settings = []): array
{
    $siteName = (string)($settings['site_name'] ?? 'Horizon Estates');
    $resetUrl = horizon_site_url() . '/reset-password?token=' . urlencode($resetToken);
    $safeName = htmlspecialchars($toName, ENT_QUOTES, 'UTF-8');

    $body = <<<HTML
<p style="margin:0 0 12px;">Hello <strong>{$safeName}</strong>,</p>
<p style="margin:0 0 14px;">We received a request to reset your {$siteName} account password. Click the button below within <strong>30 minutes</strong> to choose a new password.</p>
<p style="margin:0;font-size:12px;color:#64748b;">If you did not request a password reset, you can safely ignore this message.</p>
HTML;

    $html = horizon_email_shell(
        $siteName,
        'Account Security',
        'Reset Your Password',
        $body,
        $resetUrl,
        'Set New Password'
    );

    $res = horizon_send_html_email($toEmail, $toName, "[{$siteName}] Password Reset Link", $html);
    return array_merge($res, ['recipient' => $toEmail]);
}

function horizon_send_contact_alert_email(array $inquiry, array $settings = []): array
{
    $adminEmail = horizon_admin_notify_email($settings);
    if ($adminEmail === '') {
        return ['sent' => false, 'recipient' => '', 'error' => 'Admin notify email not configured.'];
    }

    $siteName = (string)($settings['site_name'] ?? 'Horizon Estates');
    $name = htmlspecialchars((string)$inquiry['name'], ENT_QUOTES, 'UTF-8');
    $email = htmlspecialchars((string)$inquiry['email'], ENT_QUOTES, 'UTF-8');
    $phone = htmlspecialchars((string)($inquiry['phone'] ?? 'Not provided'), ENT_QUOTES, 'UTF-8');
    $interest = htmlspecialchars((string)$inquiry['interest'], ENT_QUOTES, 'UTF-8');
    $message = nl2br(htmlspecialchars((string)($inquiry['message'] ?? ''), ENT_QUOTES, 'UTF-8'));

    $body = <<<HTML
<p style="margin:0 0 14px;">A new client consultation request arrived via the website contact form.</p>
<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 18px;">
  <p style="margin:4px 0;"><strong>Name:</strong> {$name}</p>
  <p style="margin:4px 0;"><strong>Email:</strong> {$email}</p>
  <p style="margin:4px 0;"><strong>Phone:</strong> {$phone}</p>
  <p style="margin:4px 0;"><strong>Interest:</strong> {$interest}</p>
  <p style="margin:8px 0 0;"><strong>Message:</strong><br/>{$message}</p>
</div>
HTML;

    $html = horizon_email_shell(
        $siteName,
        'New Lead / Inquiry',
        "New Consultation from {$inquiry['name']}",
        $body,
        horizon_site_url() . '/admin?tab=contacts',
        'View Lead in Admin Panel'
    );

    $res = horizon_send_html_email(
        $adminEmail,
        $siteName . ' Admin',
        "[{$siteName}] New Lead: {$inquiry['name']} ({$inquiry['interest']})",
        $html
    );

    return array_merge($res, ['recipient' => $adminEmail]);
}
