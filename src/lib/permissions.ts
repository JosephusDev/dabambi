/**
 * Controlo de acesso do plugin `admin` do Better Auth.
 *
 * Só o administrador pode usar os endpoints de gestão de contas (criar, banir,
 * mudar perfil…). Consultores e clientes não têm permissões sobre outras contas.
 * Este ficheiro é importado também no cliente (authClient), por isso não tem segredos.
 */
import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

export const ac = createAccessControl(defaultStatements);

export const roles = {
  admin: ac.newRole({ ...adminAc.statements }),
  consultor: ac.newRole({ user: [], session: [] }),
  cliente: ac.newRole({ user: [], session: [] }),
};
