"use client";

import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem } from "@/components/ui/menu";
import type { Website } from "@/features/websites/websites.service";
import { getApiErrorMessage } from "@/lib/apiError";
import { Ellipsis, ExternalLink, Pause, Play, RefreshCw } from "lucide-react";
import { useChangeWebsite, useStartAudit } from "./admin.service";

const WebsiteActionsMenu = ({ website }: { website: Website }) => {
  const changeWebsite = useChangeWebsite(website.id);
  const startAudit = useStartAudit(website.id);
  const isActive = website.status === "active";

  const showResult = (done: string) => ({
    onSuccess: () => showToast("success", done),
    onError: (error: Error) => showToast("error", getApiErrorMessage(error)),
  });

  return (
    <Menu
      trigger={
        <Button
          variant="ghost"
          size="icon"
          isLoading={changeWebsite.isPending || startAudit.isPending}
          aria-label={`Actions for ${website.name}`}
          className="data-[state=open]:bg-(--bg-muted)"
        >
          <Ellipsis className="size-5" aria-hidden />
        </Button>
      }
    >
      <MenuItem
        disabled={!isActive}
        onSelect={() =>
          startAudit.mutate(undefined, showResult("Audit started"))
        }
      >
        <RefreshCw aria-hidden />
        Audit now
      </MenuItem>
      <MenuItem
        onSelect={() =>
          changeWebsite.mutate(
            isActive ? "paused" : "active",
            showResult(isActive ? "Website paused" : "Website resumed"),
          )
        }
      >
        {isActive ? <Pause aria-hidden /> : <Play aria-hidden />}
        {isActive ? "Pause website" : "Resume website"}
      </MenuItem>
      <MenuItem asChild>
        <a href={website.url} target="_blank" rel="noopener noreferrer">
          <ExternalLink aria-hidden />
          Visit website
        </a>
      </MenuItem>
    </Menu>
  );
};

export default WebsiteActionsMenu;
