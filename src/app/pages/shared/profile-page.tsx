import { ProfilePage as ProfileFeaturePage } from "@/features/profile/components/profile-page";

export function ProfilePage({ embedded }: { embedded?: boolean }) {
  return <ProfileFeaturePage embedded={embedded} />;
}

export default ProfilePage;
