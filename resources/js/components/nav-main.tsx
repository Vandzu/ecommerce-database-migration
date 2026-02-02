import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem
} from "@/components/ui/sidebar";
import { SharedData, type NavItem } from "@/types";
import { Link, usePage } from "@inertiajs/react";

export function NavMain({ items = [] }: { items: NavItem[] }) {
  const page = usePage<SharedData>();
  const { auth } = page.props;
  return (
    <SidebarGroup className="px-2 py-0">
      <SidebarGroupLabel>Administração</SidebarGroupLabel>
      <SidebarMenu>
        {items.filter((item) => !item.isAdminOnly || (item.isAdminOnly && auth?.user?.id)).map((item) => (
          <SidebarMenuItem key={item.title}>
            <SidebarMenuButton
              asChild
              isActive={
                page.url == item.href ||
                (item.hasSubRoutes && page.url.startsWith(item.href))
              }
              tooltip={{ children: item.title }}
            >
              <Link href={item.href} prefetch>
                {item.icon && <item.icon />}
                <span>{item.title}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
