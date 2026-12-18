<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PasswordAkanKedaluwarsa extends Notification
{
    public function __construct(
        public int $sisaHari,
        public string $berakhir,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $kapan = match (true) {
            $this->sisaHari <= 0 => 'today',
            $this->sisaHari === 1 => 'tomorrow',
            default => "in {$this->sisaHari} days",
        };

        return (new MailMessage)
            ->subject("[DIGITrack] Your password will expire {$kapan}")
            ->greeting('Hello '.$notifiable->name.',')
            ->line("Your DIGITrack password will expire **{$kapan}** ({$this->berakhir}).")
            ->line('Please change it before then. After it expires you will be forced to change it before you can use the system.')
            ->action('Change password now', route('profile.edit'))
            ->line('This is an automated message from DIGITrack. We never ask for your password by email.');
    }
}