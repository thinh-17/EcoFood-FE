import { FeedbackMessage } from "../../../../components/FeedbackMessage.jsx";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { CoreCard, CoreModal, CoreTable, useDisclosure } from "@thinh-17/fe-core";
import { CoreButton } from "@thinh-17/fe-core";
import { PageHeader as CorePageHeader } from "../../../../components/PageHeader.jsx";

import { ROUTES } from "../../../../constants/routes.js";
import { useUserDirectory } from "../../hooks/useUserDirectory.js";
import { UserCreateForm } from "../../components/UserCreateForm.jsx";
import { accountDisplayName, accountInitials } from "../../../account/lib/account.lib.js";
import "./UserListPage.css";

const PAGE_SIZE = 20;

const COLUMNS = [
  { accessorKey: "firstName", header: "User", meta: { sortable: true, sortField: "firstName" }, cell: ({ row }) => <UserIdentity user={row.original} /> },
  { accessorKey: "relationship", header: "Relationship" },
];

// The button has no handler of its own: its click bubbles to the row.
function UserIdentity({ user }) {
  const name = accountDisplayName(user);
  return <button type="button" className="user-identity">
    <span className="user-identity__avatar" aria-hidden="true">{accountInitials(user)}</span>
    <span className="user-identity__text">
      <span className="user-identity__name">{name}</span>
      {user.email && user.email !== name && <span className="user-identity__email">{user.email}</span>}
    </span>
  </button>;
}

/** Mirrors TenantListPage's directory + row-click detail pattern exactly. */
export function UserListPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState({ field: "updatedAt", direction: "desc" });
  const [search, setSearch] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const { data, isLoading, isError, error } = useUserDirectory({
    page,
    size: PAGE_SIZE,
    sort: `${sort.field},${sort.direction}`,
    search,
    hasSearched,
  });

  const createModal = useDisclosure(false);

  const columns = useMemo(() => COLUMNS, []);

  function handleSearchChange(event) {
    setSearch(event.target.value);
    setHasSearched(true);
    setPage(0);
  }

  function handleSortChange(nextSort) {
    setSort(nextSort);
    setPage(0);
  }

  function handleRowClick(user) {
    navigate(`${ROUTES.USERS}/${user.id}`);
  }

  return (
    <div className="eco-module-page user-list-page">
      <CorePageHeader
        eyebrow="EcoFood Platform"
        title="Users"
        description="Manage the system's list of users."
        aside={<CoreButton onClick={createModal.open}>+ New User</CoreButton>}
      />

      {isError && (
        <FeedbackMessage>
          {error?.response?.data?.message || "Failed to load users."}
        </FeedbackMessage>
      )}

      <CoreCard>
        <input
          type="search"
          className="fe-input user-list__search"
          placeholder="Search users by name..."
          value={search}
          onChange={handleSearchChange}
        />

        <CoreTable
          columns={columns}
          data={data?.content ?? []}
          loading={isLoading}
          page={data?.page ?? page}
          pageSize={data?.size ?? PAGE_SIZE}
          totalElements={data?.totalElements ?? 0}
          sort={sort}
          onSortChange={handleSortChange}
          onPageChange={setPage}
          onRowClick={handleRowClick}
          emptyTitle="No users found"
          emptyDescription="Try a different search term."
        />
      </CoreCard>

      <CoreModal isOpen={createModal.isOpen} onClose={createModal.close} title="New User" size="lg">
        <UserCreateForm onCancel={createModal.close} onCreated={createModal.close} />
      </CoreModal>
    </div>
  );
}
