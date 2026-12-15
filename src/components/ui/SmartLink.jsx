// Next <Link> for internal paths, plain <a> for external / mailto / tel.
import Link from "next/link";
import { isExternal } from "@/lib/content";

export default function SmartLink({ href = "#", children, ...rest }) {
  if (isExternal(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}
