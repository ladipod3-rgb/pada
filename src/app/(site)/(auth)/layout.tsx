import { Adire } from "@/components/adire";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto max-w-md px-4 pt-8 md:pt-14">
      <div className="tag-shape rounded-b-2xl bg-white [--cut:40px]">
        <div className="tag-hole relative h-24 overflow-hidden">
          <Adire seed="welcome-back" category="jewellery" cell={56} className="absolute inset-0" />
        </div>
        <div className="p-6 sm:p-8">{children}</div>
      </div>
    </div>
  );
}
