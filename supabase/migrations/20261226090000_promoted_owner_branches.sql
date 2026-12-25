-- Owners are members of every branch, but only the INSERT trigger did that: staff promoted to owner, or an owner
-- reactivated after a branch was opened, missed branches. Same function, now on those updates too.
create trigger profiles_after_promotion
  after update of role, is_active on public.profiles
  for each row
  when (new.role = 'owner' and new.is_active and (old.role <> 'owner' or not old.is_active))
  execute function private.profiles_after_insert();
