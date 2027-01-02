import type React from 'react';
import { X, Megaphone } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';

import { useTranslation } from 'react-i18next';
export interface AnnouncementInfo {
  id: string;
  active: boolean;
  title: string;
  message: string;
  publishedAt?: string;
  htmlUrl?: string;
}

interface AnnouncementDialogProps {
  isOpen: boolean;
  onClose: () => void;
  announcement: AnnouncementInfo | null;
  onDismiss: (id: string) => void;
}

const AnnouncementDialog: React.FC<AnnouncementDialogProps> = ({
  isOpen,
  onClose,
  announcement,
  onDismiss,
}) => {
  const { t } = useTranslation();
  if (!announcement || !announcement.active) return null;

  const handleDismiss = () => {
    onDismiss(announcement.id);
    onClose();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-xl max-h-[85vh] flex flex-col p-0 overflow-hidden rounded-2xl border border-border/80 bg-card text-card-foreground shadow-2xl">
        <AlertDialogHeader className="px-6 pt-6 pb-4 border-b border-border/60 flex-row items-center justify-between space-y-0">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-primary/12 text-primary">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <AlertDialogTitle className="text-xl font-bold tracking-tight">
                {announcement.title ||
                  t('announcementDialog.announcement', 'Announcement')}
              </AlertDialogTitle>
              {announcement.publishedAt && (
                <AlertDialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {t('announcementDialog.published2', 'Published: {{value}}', {
                    value: new Date(
                      announcement.publishedAt
                    ).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    }),
                  })}
                </AlertDialogDescription>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted transition-colors"
            aria-label={t('common.close', 'Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </AlertDialogHeader>

        <div className="px-6 py-4 overflow-y-auto flex-1 text-sm leading-relaxed text-foreground">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ ...props }) => (
                <h1
                  className="text-base font-bold mt-3 mb-2 first:mt-0 text-foreground"
                  {...props}
                />
              ),
              h2: ({ ...props }) => (
                <h2
                  className="text-sm font-semibold mt-3 mb-1 first:mt-0 text-foreground"
                  {...props}
                />
              ),
              h3: ({ ...props }) => (
                <h3
                  className="text-sm font-semibold mt-2 mb-1 first:mt-0 text-foreground"
                  {...props}
                />
              ),
              p: ({ ...props }) => (
                <p className="mb-2 last:mb-0 whitespace-pre-wrap" {...props} />
              ),
              ul: ({ ...props }) => (
                <ul
                  className="list-disc pl-4 mb-2 last:mb-0 space-y-1"
                  {...props}
                />
              ),
              ol: ({ ...props }) => (
                <ol
                  className="list-decimal pl-4 mb-2 last:mb-0 space-y-1"
                  {...props}
                />
              ),
              li: ({ ...props }) => (
                <li className="mb-0.5 whitespace-pre-wrap" {...props} />
              ),
              code: ({ ...props }) => (
                <code
                  className="bg-muted/80 px-1.5 py-0.5 rounded-md font-mono text-[0.85em]"
                  {...props}
                />
              ),
              pre: ({ ...props }) => (
                <pre
                  className="bg-muted/60 p-3 rounded-xl overflow-x-auto my-2 font-mono text-xs border border-border/60"
                  {...props}
                />
              ),
              blockquote: ({ ...props }) => (
                <blockquote
                  className="border-l-2 border-primary/40 pl-3 italic my-2 text-muted-foreground"
                  {...props}
                />
              ),
              a: ({ href, children, ...props }) => (
                <a
                  href={href}
                  className="text-primary hover:underline font-medium"
                  target="_blank"
                  rel="noopener noreferrer"
                  {...props}
                >
                  {children}
                </a>
              ),
            }}
          >
            {announcement.message}
          </ReactMarkdown>
        </div>

        <AlertDialogFooter className="px-6 py-4 border-t border-border/60 flex items-center justify-end space-x-3 bg-muted/20">
          <AlertDialogCancel
            onClick={handleDismiss}
            className="mt-0 border-0 bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground px-5 py-2 font-medium rounded-xl text-sm transition-colors"
          >
            {t('announcementDialog.gotItDonTShow', "Got it, don't show again")}
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default AnnouncementDialog;
